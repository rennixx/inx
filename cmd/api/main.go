package main

import (
	"context"
	"encoding/json"
	"fmt"
	"log"
	"os"
	"sort"
	"strings"
	"sync"
	"time"

	"github.com/gofiber/fiber/v2"
	"github.com/gofiber/fiber/v2/middleware/cors"
	"github.com/gofiber/fiber/v2/middleware/logger"
	"github.com/gofiber/fiber/v2/middleware/recover"

	"github.com/h4mah/inx/pkg/adapter"
	"github.com/h4mah/inx/pkg/proxy"
	"github.com/h4mah/inx/pkg/scraper"
	"github.com/h4mah/inx/pkg/worker"
)

// IngestionService handles scraping and caching of series data
type IngestionService struct {
	mu           sync.RWMutex
	adapter      adapter.SourceAdapter
	cachedSeries []scraper.Title
	lastUpdated  time.Time
	isScraping   bool
	pool         *worker.WorkerPool
	readEvents   []scraper.ReadEvent // Track read events for popularity
}

// NewIngestionService creates a new ingestion service
func NewIngestionService() *IngestionService {
	// Use MangaDex API with Drake Scans group filter
	// Group ID: 50caf96d-fe2b-4638-9d13-4954b782e112
	mangadexAdapter := adapter.NewMangaDexAdapter("50caf96d-fe2b-4638-9d13-4954b782e112")

	return &IngestionService{
		adapter:    mangadexAdapter,
		pool:       worker.NewWorkerPool(5, 100),
		readEvents: loadReadEvents(),
	}
}

// Start begins background scraping
func (is *IngestionService) Start(ctx context.Context) {
	is.pool.Start()

	// Initial scrape
	is.scrapeAll(ctx)

	// Refresh every 10 minutes
	ticker := time.NewTicker(10 * time.Minute)
	defer ticker.Stop()

	for {
		select {
		case <-ctx.Done():
			is.pool.Stop()
			return
		case <-ticker.C:
			is.scrapeAll(ctx)
		}
	}
}

// scrapeAll fetches all series from the adapter
func (is *IngestionService) scrapeAll(ctx context.Context) {
	is.mu.Lock()
	if is.isScraping {
		is.mu.Unlock()
		return
	}
	is.isScraping = true
	is.mu.Unlock()

	defer func() {
		is.mu.Lock()
		is.isScraping = false
		is.mu.Unlock()
	}()

	log.Println("Starting scrape of source...")

	// Fetch latest updates from adapter
	seriesList, err := is.adapter.GetLatestUpdates()
	if err != nil {
		log.Printf("Error scraping: %v", err)
		return
	}

	log.Printf("Found %d series from source", len(seriesList))

	// Convert to scraper.Title format
	var titles []scraper.Title
	now := time.Now()

	for _, s := range seriesList {
		// Use the ID from metadata (MangaDex UUID for MangaDexAdapter)
		id := s.ID
		if id == "" {
			// Fallback for adapters that don't provide ID
			id = fmt.Sprintf("src-%d", time.Now().UnixNano())
		}

		titles = append(titles, scraper.Title{
			ID:               id,
			Title:            s.Title,
			AltTitles:        s.AltTitles,
			CoverImage:       s.CoverImage,
			Description:      s.Description,
			Type:             s.Type,
			Status:           s.Status,
			Genres:           s.Genres,
			Year:             s.Year,
			OriginalLanguage: s.OriginalLanguage,
			UpdatedAt:        now,
		})
	}

	// Update cache
	is.mu.Lock()
	is.cachedSeries = titles
	is.lastUpdated = now
	is.mu.Unlock()

	log.Printf("Successfully cached %d series", len(titles))
}

// GetSeries returns all cached series
func (is *IngestionService) GetSeries() []scraper.Title {
	is.mu.RLock()
	defer is.mu.RUnlock()
	return is.cachedSeries
}

// SearchSeries searches cached series
func (is *IngestionService) SearchSeries(query string) []scraper.Title {
	is.mu.RLock()
	defer is.mu.RUnlock()

	query = strings.ToLower(query)
	var results []scraper.Title

	for _, title := range is.cachedSeries {
		if strings.Contains(strings.ToLower(title.Title), query) {
			results = append(results, title)
		}
	}

	return results
}

// GetSeriesByID returns a specific series
func (is *IngestionService) GetSeriesByID(id string) (*scraper.Title, bool) {
	is.mu.RLock()
	defer is.mu.RUnlock()

	for _, title := range is.cachedSeries {
		if title.ID == id {
			return &title, true
		}
	}
	return nil, false
}

// ForceScrape triggers an immediate scrape
func (is *IngestionService) ForceScrape(ctx context.Context) error {
	go is.scrapeAll(ctx)
	return nil
}

// loadReadEvents loads read events from disk
func loadReadEvents() []scraper.ReadEvent {
	var events []scraper.ReadEvent

	data, err := os.ReadFile("read_events.json")
	if err != nil {
		if os.IsNotExist(err) {
			return events
		}
		log.Printf("Error loading read events: %v", err)
		return events
	}

	if err := json.Unmarshal(data, &events); err != nil {
		log.Printf("Error parsing read events: %v", err)
		return events
	}

	return events
}

// saveReadEvents saves read events to disk
func saveReadEvents(events []scraper.ReadEvent) error {
	data, err := json.MarshalIndent(events, "", "  ")
	if err != nil {
		return err
	}
	return os.WriteFile("read_events.json", data, 0644)
}

// TrackRead records a read event
func (is *IngestionService) TrackRead(seriesID, chapterID string) {
	is.mu.Lock()
	defer is.mu.Unlock()

	event := scraper.ReadEvent{
		SeriesID:  seriesID,
		ChapterID: chapterID,
		Timestamp: time.Now(),
	}

	is.readEvents = append(is.readEvents, event)

	// Save to disk asynchronously
	go func() {
		if err := saveReadEvents(is.readEvents); err != nil {
			log.Printf("Error saving read events: %v", err)
		}
	}()
}

// GetPopularSeries returns series sorted by read count for a time period
func (is *IngestionService) GetPopularSeries(period string, limit int) []scraper.PopularSeries {
	is.mu.RLock()
	defer is.mu.RUnlock()

	// Calculate time cutoff based on period
	var cutoff time.Time
	switch period {
	case "day":
		cutoff = time.Now().Add(-24 * time.Hour)
	case "week":
		cutoff = time.Now().Add(-7 * 24 * time.Hour)
	case "month":
		cutoff = time.Now().Add(-30 * 24 * time.Hour)
	default:
		cutoff = time.Now().Add(-24 * time.Hour)
	}

	// Count reads per series within the time period
	readCounts := make(map[string]int)
	lastReadAt := make(map[string]time.Time)

	for _, event := range is.readEvents {
		if event.Timestamp.Before(cutoff) {
			continue
		}
		readCounts[event.SeriesID]++
		if lastReadAt[event.SeriesID].IsZero() || event.Timestamp.After(lastReadAt[event.SeriesID]) {
			lastReadAt[event.SeriesID] = event.Timestamp
		}
	}

	// Build popular series list
	var popular []scraper.PopularSeries
	now := time.Now()

	for _, title := range is.cachedSeries {
		readCount := readCounts[title.ID]
		if readCount == 0 {
			continue // Only include series that have been read
		}

		lastRead := lastReadAt[title.ID]
		if lastRead.IsZero() {
			lastRead = now
		}

		popular = append(popular, scraper.PopularSeries{
			Title:      title,
			ReadCount:  readCount,
			LastReadAt: lastRead,
		})
	}

	// Sort by read count (descending)
	sort.Slice(popular, func(i, j int) bool {
		return popular[i].ReadCount > popular[j].ReadCount
	})

	// Apply limit
	if limit > 0 && len(popular) > limit {
		popular = popular[:limit]
	}

	return popular
}

func main() {
	// Create Fiber app
	app := fiber.New(fiber.Config{
		AppName:               "RYNX API v1.0",
		DisableStartupMessage: false,
		EnablePrintRoutes:     true,
		ErrorHandler: func(c *fiber.Ctx, err error) error {
			code := fiber.StatusInternalServerError
			if e, ok := err.(*fiber.Error); ok {
				code = e.Code
			}
			return c.Status(code).JSON(fiber.Map{
				"error": err.Error(),
			})
		},
	})

	// Middleware
	app.Use(recover.New())
	app.Use(logger.New(logger.Config{
		Format:     "[${time}] ${status} - ${method} ${path} - ${latency}\n",
		TimeFormat: "2006-01-02 15:04:05",
	}))

	// Get frontend URL from env or use default
	frontendURL := os.Getenv("FRONTEND_URL")
	if frontendURL == "" {
		frontendURL = "http://localhost:3000"
	}

	// Configure CORS
	app.Use(cors.New(cors.Config{
		AllowOrigins:     frontendURL,
		AllowMethods:     "GET,POST,OPTIONS",
		AllowHeaders:     "Content-Type,Authorization,X-Requested-With",
		AllowCredentials: true,
		MaxAge:           86400,
	}))

	// Initialize ingestion service (real scraping)
	ingestionService := NewIngestionService()

	// Start background scraping in goroutine
	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()
	go ingestionService.Start(ctx)

	// Also keep mock service for fallback
	scraperService := scraper.NewMockService()

	// Health check
	app.Get("/health", func(c *fiber.Ctx) error {
		ingestionService.mu.RLock()
		seriesCount := len(ingestionService.cachedSeries)
		lastUpdate := ingestionService.lastUpdated
		isScraping := ingestionService.isScraping
		ingestionService.mu.RUnlock()

		return c.JSON(fiber.Map{
			"status":       "ok",
			"service":      "RYNX API",
			"series_count": seriesCount,
			"last_updated": lastUpdate,
			"is_scraping":  isScraping,
			"source":       ingestionService.adapter.GetSourceURL(),
		})
	})

	// API routes
	api := app.Group("/api")

	// Trending titles endpoint (now uses real data)
	api.Get("/trending", func(c *fiber.Ctx) error {
		titles := ingestionService.GetSeries()

		// Fall back to mock if no data yet
		if len(titles) == 0 {
			titles = scraperService.GetTrendingTitles()
		}

		return c.JSON(fiber.Map{
			"data":   titles,
			"count":  len(titles),
			"source": ingestionService.adapter.GetSourceURL(),
		})
	})

	// Single title endpoint
	api.Get("/titles/:id", func(c *fiber.Ctx) error {
		id := c.Params("id")

		// Try ingestion service first
		if title, found := ingestionService.GetSeriesByID(id); found {
			return c.JSON(title)
		}

		// Fall back to mock service
		if title, found := scraperService.GetTitleByID(id); found {
			return c.JSON(title)
		}

		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{
			"error": "Title not found",
		})
	})

	// Search endpoint (now searches real data)
	api.Get("/search", func(c *fiber.Ctx) error {
		query := strings.TrimSpace(c.Query("q", ""))
		if query == "" {
			return c.JSON(fiber.Map{
				"results": []interface{}{},
				"count":   0,
			})
		}

		results := ingestionService.SearchSeries(query)

		return c.JSON(fiber.Map{
			"results": results,
			"count":   len(results),
		})
	})

	// Paginated series endpoint - lazy loads directly from MangaDex
	api.Get("/series", func(c *fiber.Ctx) error {
		limit := 100
		offset := 0
		seriesType := c.Query("type", "")
		seriesStatus := c.Query("status", "")
		seriesYearStr := c.Query("year", "")
		var seriesYear *int = nil

		if limitStr := c.Query("limit"); limitStr != "" {
			fmt.Sscanf(limitStr, "%d", &limit)
		}
		if offsetStr := c.Query("offset"); offsetStr != "" {
			fmt.Sscanf(offsetStr, "%d", &offset)
		}
		if seriesYearStr != "" {
			var year int
			if _, err := fmt.Sscanf(seriesYearStr, "%d", &year); err == nil {
				seriesYear = &year
			}
		}

		// Cap limit to 100
		if limit > 100 {
			limit = 100
		}

		// Get paginated data directly from adapter
		if mdAdapter, ok := ingestionService.adapter.(*adapter.MangaDexAdapter); ok {
			result, err := mdAdapter.GetSeriesPaginated(limit, offset, seriesType)
			if err != nil {
				log.Printf("Error fetching paginated series: %v", err)
				return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
					"error": "Failed to fetch series",
				})
			}

			// Convert to scraper.Title format and filter by status/year if needed
			var titles []scraper.Title
			now := time.Now()
			for _, s := range result.Data {
				// Apply status filter if specified
				if seriesStatus != "" && s.Status != seriesStatus {
					continue
				}

				// Apply year filter if specified
				if seriesYear != nil && s.Year != nil && *s.Year != *seriesYear {
					continue
				}

				titles = append(titles, scraper.Title{
					ID:               s.ID,
					Title:            s.Title,
					AltTitles:        s.AltTitles,
					CoverImage:       s.CoverImage,
					Description:      s.Description,
					Type:             s.Type,
					Status:           s.Status,
					Genres:           s.Genres,
					Year:             s.Year,
					OriginalLanguage: s.OriginalLanguage,
					UpdatedAt:        now,
				})
			}

			// Adjust total if status/year filter is applied (approximate)
			total := result.Total
			if seriesStatus != "" || seriesYear != nil {
				total = len(titles)
			}

			return c.JSON(fiber.Map{
				"data":   titles,
				"total":  total,
				"limit":  result.Limit,
				"offset": result.Offset,
			})
		}

		return c.Status(fiber.StatusNotImplemented).JSON(fiber.Map{
			"error": "Pagination not available for this adapter",
		})
	})

	// Debug endpoint to see current cache status
	api.Get("/debug/status", func(c *fiber.Ctx) error {
		ingestionService.mu.RLock()
		defer ingestionService.mu.RUnlock()

		return c.JSON(fiber.Map{
			"source_url":   ingestionService.adapter.GetSourceURL(),
			"series_count": len(ingestionService.cachedSeries),
			"last_updated": ingestionService.lastUpdated,
			"is_scraping":  ingestionService.isScraping,
			"series":       ingestionService.cachedSeries,
		})
	})

	// Force re-scrape endpoint (admin only)
	api.Post("/admin/scrape", func(c *fiber.Ctx) error {
		err := ingestionService.ForceScrape(ctx)
		if err != nil {
			return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
				"error": "Failed to trigger scrape",
			})
		}
		return c.JSON(fiber.Map{
			"message": "Scrape triggered",
		})
	})

	// Chapter pages endpoint - uses MangaDex adapter
	api.Get("/chapters/:chapterId/pages", func(c *fiber.Ctx) error {
		chapterID := c.Params("chapterId")

		// Try to get pages from MangaDex adapter
		if mdAdapter, ok := ingestionService.adapter.(*adapter.MangaDexAdapter); ok {
			pages, err := mdAdapter.GetChapterPages(chapterID)
			if err != nil {
				log.Printf("Error fetching chapter pages: %v", err)
				return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
					"error": "Failed to fetch chapter pages",
				})
			}

			// Convert to response format
			var result []map[string]interface{}
			for _, page := range pages {
				result = append(result, map[string]interface{}{
					"id":        fmt.Sprintf("page-%d", page.PageOrder),
					"imageUrl":  page.ImageURL,
					"pageOrder": page.PageOrder,
				})
			}

			return c.JSON(fiber.Map{
				"chapterId": chapterID,
				"pages":     result,
				"count":     len(result),
			})
		}

		// Fallback to mock pages
		var pages []map[string]interface{}
		for i := 1; i <= 20; i++ {
			pages = append(pages, map[string]interface{}{
				"id":        fmt.Sprintf("page-%d", i),
				"imageUrl":  fmt.Sprintf("https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&h=1200&fit=crop&page=%d", i),
				"pageOrder": i,
			})
		}

		return c.JSON(fiber.Map{
			"chapterId": chapterID,
			"pages":     pages,
			"count":     len(pages),
		})
	})

	// Manga chapters endpoint (paginated)
	api.Get("/manga/:mangaId/chapters", func(c *fiber.Ctx) error {
		mangaID := c.Params("mangaId")

		// Get pagination params
		limit := 100 // default page size
		offset := 0

		if limitStr := c.Query("limit"); limitStr != "" {
			fmt.Sscanf(limitStr, "%d", &limit)
		}
		if offsetStr := c.Query("offset"); offsetStr != "" {
			fmt.Sscanf(offsetStr, "%d", &offset)
		}

		// Cap the limit to prevent excessive requests
		if limit > 500 {
			limit = 500
		}

		// Try to get chapters from MangaDex adapter
		if mdAdapter, ok := ingestionService.adapter.(*adapter.MangaDexAdapter); ok {
			chapters, total, err := mdAdapter.GetChaptersPaginated(mangaID, limit, offset)
			if err != nil {
				log.Printf("Error fetching chapters: %v", err)
				return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
					"error": "Failed to fetch chapters",
				})
			}

			// Convert to response format
			var result []map[string]interface{}
			for _, ch := range chapters {
				result = append(result, map[string]interface{}{
					"id":            ch.URL,
					"chapterNumber": ch.ChapterNumber,
					"title":         ch.Title,
					"releaseDate":   ch.ReleaseDate,
				})
			}

			return c.JSON(fiber.Map{
				"mangaId":  mangaID,
				"chapters": result,
				"count":    len(result),
				"total":    total,
				"offset":   offset,
				"limit":    limit,
			})
		}

		return c.Status(fiber.StatusNotImplemented).JSON(fiber.Map{
			"error": "Chapter fetching not available for this adapter",
		})
	})

	// Track read endpoint - call when user reads a chapter
	api.Post("/track-read", func(c *fiber.Ctx) error {
		var req struct {
			SeriesID  string `json:"seriesId"`
			ChapterID string `json:"chapterId"`
		}

		if err := c.BodyParser(&req); err != nil {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
				"error": "Invalid request body",
			})
		}

		if req.SeriesID == "" || req.ChapterID == "" {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
				"error": "seriesId and chapterId are required",
			})
		}

		ingestionService.TrackRead(req.SeriesID, req.ChapterID)

		return c.JSON(fiber.Map{
			"success": true,
		})
	})

	// Popular series by time period endpoint - now uses actual read counts
	api.Get("/popular", func(c *fiber.Ctx) error {
		period := c.Query("period", "day")
		limit := 100
		if limitStr := c.Query("limit"); limitStr != "" {
			fmt.Sscanf(limitStr, "%d", &limit)
		}

		popular := ingestionService.GetPopularSeries(period, limit)

		return c.JSON(fiber.Map{
			"data":   popular,
			"count":  len(popular),
			"period":  period,
		})
	})

	// Daily trending endpoint
	api.Get("/trending/daily", func(c *fiber.Ctx) error {
		limit := 12
		if limitStr := c.Query("limit"); limitStr != "" {
			fmt.Sscanf(limitStr, "%d", &limit)
		}

		titles := ingestionService.GetSeries()
		series := titles

		if len(series) > limit {
			series = series[:limit]
		}

		return c.JSON(fiber.Map{
			"data":  series,
			"count": len(series),
		})
	})

	// Recent updates endpoint
	api.Get("/recent", func(c *fiber.Ctx) error {
		limit := 8
		if limitStr := c.Query("limit"); limitStr != "" {
			fmt.Sscanf(limitStr, "%d", &limit)
		}

		titles := ingestionService.GetSeries()
		series := titles

		if len(series) > limit {
			series = series[:limit]
		}

		return c.JSON(fiber.Map{
			"data":  series,
			"count": len(series),
		})
	})

	// Image proxy endpoint
	api.Get("/proxy", proxy.Handler)

	// Start server
	port := os.Getenv("PORT")
	if port == "" {
		port = "3001"
	}

	log.Printf("Server starting on port %s (CORS allowed for: %s)", port, frontendURL)
	log.Printf("Scraping from: %s", ingestionService.adapter.GetSourceURL())

	if err := app.Listen(":" + port); err != nil {
		log.Fatal(err)
	}
}

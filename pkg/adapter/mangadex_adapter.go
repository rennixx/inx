package adapter

import (
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"net/http/httputil"
	"net/url"
	"time"
)

// MangaDexAdapter implements SourceAdapter using MangaDex public API
type MangaDexAdapter struct {
	*BaseAdapter
	GroupID string // For filtering by group (e.g., Drake Scans)
}

// NewMangaDexAdapter creates a new MangaDex API adapter
func NewMangaDexAdapter(groupID string) *MangaDexAdapter {
	return &MangaDexAdapter{
		BaseAdapter: NewBaseAdapter("https://api.mangadex.org"),
		GroupID:     groupID,
	}
}

// MangaDexAPIResponse represents the API response structure
type MangaDexAPIResponse struct {
	Data       []MangaDexManga `json:"data"`
	Limit      int             `json:"limit"`
	Offset     int             `json:"offset"`
	Total      int             `json:"total"`
}

type MangaDexManga struct {
	ID         string                   `json:"id"`
	Type       string                   `json:"type"`
	Attributes MangaDexMangaAttributes  `json:"attributes"`
	Relationships []MangaDexRelationship `json:"relationships"`
}

type MangaDexMangaAttributes struct {
	Title        map[string]string `json:"title"`
	AltTitles    []map[string]string `json:"altTitles"`
	Description  map[string]string `json:"description"`
	OriginalLanguage string         `json:"originalLanguage"`
	Status       string            `json:"status"`
	Year         *int              `json:"year"`
	Tags         []MangaDexTag     `json:"tags"`
	State        string            `json:"state"`
}

type MangaDexTag struct {
	ID         string                   `json:"id"`
	Type       string                   `json:"type"`
	Attributes MangaDexTagAttributes    `json:"attributes"`
}

type MangaDexTagAttributes struct {
	Name map[string]string `json:"name"`
}

type MangaDexRelationship struct {
	ID         string                   `json:"id"`
	Type       string                   `json:"type"`
	Attributes map[string]interface{}   `json:"attributes"`
}

type MangaDexCoverResponse struct {
	Data []MangaDexCover `json:"data"`
}

type MangaDexCover struct {
	ID         string                  `json:"id"`
	Attributes MangaDexCoverAttributes `json:"attributes"`
}

type MangaDexCoverAttributes struct {
	FileName   string `json:"fileName"`
	MangaID    string `json:"manga"`
	Volume     string `json:"volume"`
}

type MangaDexAuthorResponse struct {
	Data []MangaDexAuthor `json:"data"`
}

type MangaDexAuthor struct {
	ID         string                     `json:"id"`
	Attributes MangaDexAuthorAttributes  `json:"attributes"`
}

type MangaDexAuthorAttributes struct {
	Name string `json:"name"`
}

// GetLatestUpdates fetches manga from MangaDex API with pagination
func (m *MangaDexAdapter) GetLatestUpdates() ([]SeriesMetadata, error) {
	log.Printf("MangaDexAdapter: Fetching from API with pagination")

	var allManga []SeriesMetadata
	offset := 0
	limit := 100 // Maximum allowed by MangaDex API
	totalFetched := 0

	for {
		// Build API URL with filters
		apiURL := m.BaseURL + "/manga"

		// Add query parameters for filtering
		params := url.Values{}
		params.Add("limit", fmt.Sprintf("%d", limit))
		params.Add("offset", fmt.Sprintf("%d", offset))
		params.Add("contentRating[]", "safe")
		params.Add("contentRating[]", "suggestive")
		params.Add("order[updatedAt]", "desc")
		params.Add("includes[]", "cover_art")
		params.Add("includes[]", "author")

		apiURL += "?" + params.Encode()
		log.Printf("MangaDexAdapter: Requesting batch (offset=%d, limit=%d)", offset, limit)

		// Make request
		req, err := http.NewRequest("GET", apiURL, nil)
		if err != nil {
			return nil, fmt.Errorf("failed to create request: %w", err)
		}

		req.Header.Set("User-Agent", m.UserAgent)
		req.Header.Set("Accept", "application/json")

		client := &http.Client{Timeout: 30 * time.Second}
		resp, err := client.Do(req)
		if err != nil {
			return nil, fmt.Errorf("request failed: %w", err)
		}
		defer resp.Body.Close()

		if resp.StatusCode != http.StatusOK {
			// Read error response for debugging
			body, _ := httputil.DumpResponse(resp, true)
			log.Printf("MangaDexAdapter: API error response: %s", string(body))
			return nil, fmt.Errorf("API returned status %d", resp.StatusCode)
		}

		var apiResp MangaDexAPIResponse
		if err := json.NewDecoder(resp.Body).Decode(&apiResp); err != nil {
			return nil, fmt.Errorf("failed to decode response: %w", err)
		}

		// Convert to SeriesMetadata
		for _, manga := range apiResp.Data {
			metadata := m.parseMangaData(manga)
			allManga = append(allManga, metadata)
		}

		totalFetched += len(apiResp.Data)
		log.Printf("MangaDexAdapter: Fetched %d manga (total: %d, total available: %d)",
			len(apiResp.Data), totalFetched, apiResp.Total)

		// Check if we've fetched all available manga
		if totalFetched >= apiResp.Total || len(apiResp.Data) == 0 {
			break
		}

		// Move to next batch
		offset += limit

		// Safety limit: don't fetch more than 1000 manga
		if totalFetched >= 1000 {
			log.Printf("MangaDexAdapter: Reached safety limit of 1000 manga")
			break
		}
	}

	log.Printf("MangaDexAdapter: Successfully fetched %d total manga", len(allManga))
	return allManga, nil
}

// parseMangaData converts MangaDex API data to SeriesMetadata
func (m *MangaDexAdapter) parseMangaData(manga MangaDexManga) SeriesMetadata {
	// Determine type based on original language
	// ja = Japanese (Manga), ko = Korean (Manhwa), zh = Chinese (Manhua)
	var seriesType string
	switch manga.Attributes.OriginalLanguage {
	case "ja":
		seriesType = "MANGA"
	case "ko":
		seriesType = "MANHWA"
	case "zh":
		seriesType = "MANHUA"
	default:
		seriesType = "MANGA" // Default to manga
	}

	metadata := SeriesMetadata{
		ID:     manga.ID, // Store MangaDex manga ID
		Status: "ONGOING",
		Type:   seriesType,
		Genres: []string{},
	}

	// Get English title
	if title, ok := manga.Attributes.Title["en"]; ok {
		metadata.Title = title
	} else {
		// Fallback to first available title
		for _, t := range manga.Attributes.Title {
			metadata.Title = t
			break
		}
	}

	// Get alternative titles (English ones from altTitles)
	for _, altTitle := range manga.Attributes.AltTitles {
		if enTitle, ok := altTitle["en"]; ok && enTitle != metadata.Title {
			metadata.AltTitles = append(metadata.AltTitles, enTitle)
		}
	}

	// Store year and original language
	metadata.Year = manga.Attributes.Year
	metadata.OriginalLanguage = manga.Attributes.OriginalLanguage

	// Get English description (no truncation, let frontend handle it)
	if desc, ok := manga.Attributes.Description["en"]; ok && desc != "" {
		metadata.Description = desc
	}

	// Parse status
	switch manga.Attributes.Status {
	case "ongoing":
		metadata.Status = "ONGOING"
	case "completed":
		metadata.Status = "COMPLETED"
	case "hiatus":
		metadata.Status = "HIATUS"
	case "cancelled":
		metadata.Status = "CANCELLED"
	default:
		metadata.Status = "UNKNOWN"
	}

	// Extract genres from tags (excluding format tags)
	formatTags := map[string]bool{
		"Manhwa": true, "Manhua": true, "4-Koma": true, "Adaptation": true,
		"Anthology": true, "Web Comic": true, "Full Color": true,
	}
	for _, tag := range manga.Attributes.Tags {
		tagName := tag.Attributes.Name["en"]
		if !formatTags[tagName] {
			metadata.Genres = append(metadata.Genres, tagName)
		}
	}

	// Extract author/artist and cover from relationships
	for _, rel := range manga.Relationships {
		if (rel.Type == "author" || rel.Type == "artist") && rel.Attributes != nil {
			if name, ok := rel.Attributes["name"].(string); ok && metadata.Author == "" {
				metadata.Author = name
			}
		} else if rel.Type == "cover_art" && rel.Attributes != nil {
			if fileName, ok := rel.Attributes["fileName"].(string); ok {
				// Build cover image URL using MangaDex's covers CDN
				metadata.CoverImage = fmt.Sprintf("https://uploads.mangadex.org/covers/%s/%s", manga.ID, fileName)
			}
		}
	}

	return metadata
}

// GetSeriesMetadata fetches detailed metadata for a specific manga
func (m *MangaDexAdapter) GetSeriesMetadata(seriesURL string) (SeriesMetadata, error) {
	// Extract manga ID from URL or use directly
	mangaID := seriesURL
	if seriesURL == "" {
		return SeriesMetadata{}, fmt.Errorf("invalid manga ID")
	}

	apiURL := fmt.Sprintf("%s/manga/%s?includes[]=cover_art&includes[]=author", m.BaseURL, mangaID)

	req, err := http.NewRequest("GET", apiURL, nil)
	if err != nil {
		return SeriesMetadata{}, fmt.Errorf("failed to create request: %w", err)
	}

	req.Header.Set("User-Agent", m.UserAgent)
	req.Header.Set("Accept", "application/json")

	client := &http.Client{Timeout: 30 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		return SeriesMetadata{}, fmt.Errorf("request failed: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return SeriesMetadata{}, fmt.Errorf("API returned status %d", resp.StatusCode)
	}

	var apiResp struct {
		Data MangaDexManga `json:"data"`
	}

	if err := json.NewDecoder(resp.Body).Decode(&apiResp); err != nil {
		return SeriesMetadata{}, fmt.Errorf("failed to decode response: %w", err)
	}

	return m.parseMangaData(apiResp.Data), nil
}

// GetChapterPages fetches pages for a chapter
func (m *MangaDexAdapter) GetChapterPages(chapterURL string) ([]PageInfo, error) {
	// Extract chapter ID
	chapterID := chapterURL

	// Get chapter data from MangaDex at-home server
	apiURL := fmt.Sprintf("%s/at-home/server/%s", m.BaseURL, chapterID)

	log.Printf("MangaDexAdapter: Fetching pages from %s", apiURL)

	req, err := http.NewRequest("GET", apiURL, nil)
	if err != nil {
		return nil, fmt.Errorf("failed to create request: %w", err)
	}

	req.Header.Set("User-Agent", m.UserAgent)
	req.Header.Set("Accept", "application/json")

	client := &http.Client{Timeout: 30 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		return nil, fmt.Errorf("request failed: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		body, _ := httputil.DumpResponse(resp, true)
		log.Printf("MangaDexAdapter: Pages API error (status %d): %s", resp.StatusCode, string(body))
		return nil, fmt.Errorf("API returned status %d", resp.StatusCode)
	}

	var chapterData struct {
		BaseURL string `json:"baseUrl"`
		Chapter struct {
			Hash string   `json:"hash"`
			Data []string `json:"data"`
		} `json:"chapter"`
	}

	if err := json.NewDecoder(resp.Body).Decode(&chapterData); err != nil {
		log.Printf("MangaDexAdapter: Failed to decode page response: %v", err)
		return nil, fmt.Errorf("failed to decode response: %w", err)
	}

	log.Printf("MangaDexAdapter: Got baseUrl=%s, hash=%s, dataFiles=%d", chapterData.BaseURL, chapterData.Chapter.Hash, len(chapterData.Chapter.Data))

	var pages []PageInfo
	for i, file := range chapterData.Chapter.Data {
		imageURL := fmt.Sprintf("%s/data/%s/%s", chapterData.BaseURL, chapterData.Chapter.Hash, file)
		pages = append(pages, PageInfo{
			ImageURL:  imageURL,
			PageOrder: i + 1,
		})
	}

	log.Printf("MangaDexAdapter: Found %d pages for chapter %s", len(pages), chapterID)
	return pages, nil
}

// GetSourceURL returns the base URL
func (m *MangaDexAdapter) GetSourceURL() string {
	return "https://mangadex.org"
}

// GetChapters fetches all chapters for a manga with pagination
func (m *MangaDexAdapter) GetChapters(mangaID string, limit int) ([]ChapterInfo, error) {
	log.Printf("MangaDexAdapter: Fetching chapters for manga %s with pagination", mangaID)

	var allChapters []ChapterInfo
	offset := 0
	requestedLimit := limit
	totalFetched := 0
	totalAvailable := 0

	// Use requested limit or default to 500 (max per request)
	if requestedLimit <= 0 || requestedLimit > 500 {
		requestedLimit = 500
	}

	for {
		apiURL := fmt.Sprintf("%s/manga/%s/feed", m.BaseURL, mangaID)

		// Add query parameters
		params := url.Values{}
		params.Add("limit", fmt.Sprintf("%d", requestedLimit))
		params.Add("offset", fmt.Sprintf("%d", offset))
		params.Add("order[chapter]", "desc")
		params.Add("translatedLanguage[]", "en")

		apiURL += "?" + params.Encode()
		log.Printf("MangaDexAdapter: Fetching chapter batch (offset=%d, limit=%d)", offset, requestedLimit)

		req, err := http.NewRequest("GET", apiURL, nil)
		if err != nil {
			return nil, fmt.Errorf("failed to create request: %w", err)
		}

		req.Header.Set("User-Agent", m.UserAgent)
		req.Header.Set("Accept", "application/json")

		client := &http.Client{Timeout: 30 * time.Second}
		resp, err := client.Do(req)
		if err != nil {
			return nil, fmt.Errorf("request failed: %w", err)
		}
		defer resp.Body.Close()

		if resp.StatusCode != http.StatusOK {
			body, _ := httputil.DumpResponse(resp, true)
			log.Printf("MangaDexAdapter: Chapters API error: %s", string(body))
			return nil, fmt.Errorf("API returned status %d", resp.StatusCode)
		}

		var apiResp struct {
			Data   []struct {
				ID         string `json:"id"`
				Attributes struct {
					Chapter    string `json:"chapter"`
					Title      string `json:"title"`
					PublishedAt string `json:"publishAt"`
				} `json:"attributes"`
			} `json:"data"`
			Limit  int `json:"limit"`
			Offset int `json:"offset"`
			Total  int `json:"total"`
		}

		if err := json.NewDecoder(resp.Body).Decode(&apiResp); err != nil {
			return nil, fmt.Errorf("failed to decode response: %w", err)
		}

		totalAvailable = apiResp.Total

		// Parse chapters
		for _, ch := range apiResp.Data {
			chapterNum := 0
			if ch.Attributes.Chapter != "" {
				fmt.Sscanf(ch.Attributes.Chapter, "%d", &chapterNum)
			}

			title := ch.Attributes.Title
			if title == "" {
				title = fmt.Sprintf("Chapter %s", ch.Attributes.Chapter)
			}

			publishedAt, _ := time.Parse(time.RFC3339, ch.Attributes.PublishedAt)

			allChapters = append(allChapters, ChapterInfo{
				ChapterNumber: chapterNum,
				Title:         title,
				URL:           ch.ID,
				ReleaseDate:   publishedAt,
			})
		}

		totalFetched += len(apiResp.Data)
		log.Printf("MangaDexAdapter: Fetched %d chapters (total: %d, total available: %d)",
			len(apiResp.Data), totalFetched, totalAvailable)

		// Check if we've fetched all available chapters
		if totalFetched >= totalAvailable || len(apiResp.Data) == 0 {
			break
		}

		// Move to next batch
		offset += requestedLimit

		// Safety limit: don't fetch more than 2000 chapters
		if totalFetched >= 2000 {
			log.Printf("MangaDexAdapter: Reached safety limit of 2000 chapters")
			break
		}
	}

	log.Printf("MangaDexAdapter: Successfully fetched %d total chapters for manga %s", len(allChapters), mangaID)
	return allChapters, nil
}

// GetChaptersPaginated fetches a specific page of chapters (for frontend pagination)
func (m *MangaDexAdapter) GetChaptersPaginated(mangaID string, limit int, offset int) ([]ChapterInfo, int, error) {
	log.Printf("MangaDexAdapter: Fetching chapters for manga %s (limit=%d, offset=%d)", mangaID, limit, offset)

	apiURL := fmt.Sprintf("%s/manga/%s/feed", m.BaseURL, mangaID)

	// Add query parameters
	params := url.Values{}
	params.Add("limit", fmt.Sprintf("%d", limit))
	params.Add("offset", fmt.Sprintf("%d", offset))
	params.Add("order[chapter]", "desc")
	params.Add("translatedLanguage[]", "en")

	apiURL += "?" + params.Encode()

	req, err := http.NewRequest("GET", apiURL, nil)
	if err != nil {
		return nil, 0, fmt.Errorf("failed to create request: %w", err)
	}

	req.Header.Set("User-Agent", m.UserAgent)
	req.Header.Set("Accept", "application/json")

	client := &http.Client{Timeout: 30 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		return nil, 0, fmt.Errorf("request failed: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		body, _ := httputil.DumpResponse(resp, true)
		log.Printf("MangaDexAdapter: Chapters API error: %s", string(body))
		return nil, 0, fmt.Errorf("API returned status %d", resp.StatusCode)
	}

	var apiResp struct {
		Data   []struct {
			ID         string `json:"id"`
			Attributes struct {
				Chapter    string `json:"chapter"`
				Title      string `json:"title"`
				PublishedAt string `json:"publishAt"`
			} `json:"attributes"`
		} `json:"data"`
		Limit  int `json:"limit"`
		Offset int `json:"offset"`
		Total  int `json:"total"`
	}

	if err := json.NewDecoder(resp.Body).Decode(&apiResp); err != nil {
		return nil, 0, fmt.Errorf("failed to decode response: %w", err)
	}

	// Parse chapters
	var chapters []ChapterInfo
	for _, ch := range apiResp.Data {
		chapterNum := 0
		if ch.Attributes.Chapter != "" {
			fmt.Sscanf(ch.Attributes.Chapter, "%d", &chapterNum)
		}

		title := ch.Attributes.Title
		if title == "" {
			title = fmt.Sprintf("Chapter %s", ch.Attributes.Chapter)
		}

		publishedAt, _ := time.Parse(time.RFC3339, ch.Attributes.PublishedAt)

		chapters = append(chapters, ChapterInfo{
			ChapterNumber: chapterNum,
			Title:         title,
			URL:           ch.ID,
			ReleaseDate:   publishedAt,
		})
	}

	log.Printf("MangaDexAdapter: Fetched %d chapters (total available: %d)", len(chapters), apiResp.Total)
	return chapters, apiResp.Total, nil
}

// GetSeriesPaginated fetches a paginated list of series with optional type filtering
func (m *MangaDexAdapter) GetSeriesPaginated(limit int, offset int, seriesType string) (PaginatedResult, error) {
	log.Printf("MangaDexAdapter: Fetching series (limit=%d, offset=%d, type=%s)", limit, offset, seriesType)

	// Build API URL with filters
	apiURL := m.BaseURL + "/manga"
	params := url.Values{}

	// Set limit (max 100 per MangaDex API)
	if limit <= 0 || limit > 100 {
		limit = 100
	}
	params.Add("limit", fmt.Sprintf("%d", limit))
	params.Add("offset", fmt.Sprintf("%d", offset))

	// Add content rating filters
	params.Add("contentRating[]", "safe")
	params.Add("contentRating[]", "suggestive")

	// Order by updated date
	params.Add("order[updatedAt]", "desc")

	// Include cover art and author
	params.Add("includes[]", "cover_art")
	params.Add("includes[]", "author")

	// Filter by type (original language) if specified
	if seriesType != "" {
		switch seriesType {
		case "MANGA":
			params.Add("originalLanguage[]", "ja")
		case "MANHWA":
			params.Add("originalLanguage[]", "ko")
		case "MANHUA":
			params.Add("originalLanguage[]", "zh")
		}
	}

	apiURL += "?" + params.Encode()

	// Make request
	req, err := http.NewRequest("GET", apiURL, nil)
	if err != nil {
		return PaginatedResult{}, fmt.Errorf("failed to create request: %w", err)
	}

	req.Header.Set("User-Agent", m.UserAgent)
	req.Header.Set("Accept", "application/json")

	client := &http.Client{Timeout: 30 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		return PaginatedResult{}, fmt.Errorf("request failed: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		body, _ := httputil.DumpResponse(resp, true)
		log.Printf("MangaDexAdapter: API error response: %s", string(body))
		return PaginatedResult{}, fmt.Errorf("API returned status %d", resp.StatusCode)
	}

	var apiResp MangaDexAPIResponse
	if err := json.NewDecoder(resp.Body).Decode(&apiResp); err != nil {
		return PaginatedResult{}, fmt.Errorf("failed to decode response: %w", err)
	}

	// Convert to SeriesMetadata
	var series []SeriesMetadata
	for _, manga := range apiResp.Data {
		metadata := m.parseMangaData(manga)
		series = append(series, metadata)
	}

	result := PaginatedResult{
		Data:   series,
		Total:  apiResp.Total,
		Limit:  apiResp.Limit,
		Offset: apiResp.Offset,
	}

	log.Printf("MangaDexAdapter: Fetched %d series (total available: %d)", len(series), apiResp.Total)
	return result, nil
}

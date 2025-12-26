package adapter

import (
	"fmt"
	"log"
	"strings"
	"time"

	"github.com/PuerkitoBio/goquery"
	"github.com/h4mah/inx/pkg/normalizer"
)

// DrakeAdapter implements SourceAdapter for drakecomic.org
type DrakeAdapter struct {
	*BaseAdapter
}

// NewDrakeAdapter creates a new DrakeAdapter instance
func NewDrakeAdapter() *DrakeAdapter {
	// Using a known manga site with Madara theme structure
	// Replace with your actual target site
	return &DrakeAdapter{
		BaseAdapter: NewBaseAdapter("https://mangasee123.com"),
	}
}

// GetLatestUpdates fetches the latest manga updates from the homepage
func (d *DrakeAdapter) GetLatestUpdates() ([]SeriesMetadata, error) {
	log.Printf("DrakeAdapter: Fetching from %s", d.BaseURL)

	html, err := d.FetchHTML(d.BaseURL)
	if err != nil {
		return nil, fmt.Errorf("failed to fetch homepage: %w", err)
	}

	doc, err := goquery.NewDocumentFromReader(strings.NewReader(html))
	if err != nil {
		return nil, fmt.Errorf("failed to parse HTML: %w", err)
	}

	var series []SeriesMetadata

	// Log page title for debugging
	if title := doc.Find("title").Text(); title != "" {
		log.Printf("DrakeAdapter: Page title: %s", title)
	}

	// Common selectors for manga sites - adjust based on actual site structure
	// Try multiple possible selectors
	selectors := []string{
		".page-item-detail",          // Generic WordPress theme
		".manga-item",                 // Madara theme
		".item-summary",               // Another common pattern
		".blog-posts .post",           // Blog style layout
		".latest-updates .manga",      // Latest updates section
		"div.manga",                   // Simple manga div
		".mangahasu-item",             // Mangahasu theme
		".wp-manga-entry",              // WP Manga theme
		".manga-listing-item",          // Manga listing
	}

	var foundItems *goquery.Selection
	for _, selector := range selectors {
		foundItems = doc.Find(selector)
		if foundItems.Length() > 0 {
			log.Printf("DrakeAdapter: Found %d items using selector: %s", foundItems.Length(), selector)
			break
		}
	}

	if foundItems == nil || foundItems.Length() == 0 {
		log.Printf("DrakeAdapter: No selectors matched, trying aggressive fallback")

		// Fallback: look for any images that might be manga covers
		doc.Find("img").Each(func(i int, s *goquery.Selection) {
			if i >= 50 { // Limit to prevent too many results
				return
			}

			// Skip small images (icons, etc)
			if width, exists := s.Attr("width"); exists {
				if width == "1" || width == "0" {
					return
				}
			}

			// Get image source
			imgSrc := ""
			if src, exists := s.Attr("src"); exists {
				imgSrc = src
			} else if dataSrc, exists := s.Attr("data-src"); exists {
				imgSrc = dataSrc
			}

			if imgSrc == "" {
				return
			}

			// Try to find title from alt attribute or nearby text
			title := ""
			if alt, exists := s.Attr("alt"); exists && alt != "" {
				title = alt
			} else if parentTitle := s.Parent().Find("h1, h2, h3, h4, .title, .manga-title").First().Text(); parentTitle != "" {
				title = parentTitle
			}

			title = normalizer.ParseSeriesTitle(title)

			// Skip if no valid title
			if title == "" || title == "manga" || len(title) < 3 {
				return
			}

			// Check for duplicates
			for _, existing := range series {
				if existing.Title == title {
					return
				}
			}

			series = append(series, SeriesMetadata{
				Title:      title,
				CoverImage: d.BuildURL(imgSrc),
				Status:     "UNKNOWN",
				Type:       "MANGA",
			})
		})

		log.Printf("DrakeAdapter: Fallback found %d series", len(series))
	} else {
		// Parse items using found selector
		foundItems.Each(func(i int, s *goquery.Selection) {
			if i >= 50 {
				return
			}

			var metadata SeriesMetadata

			// Extract title
			if titleEl := s.Find("h3, h4, h5, .post-title, .manga-title, .entry-title").First(); titleEl.Length() > 0 {
				metadata.Title = strings.TrimSpace(titleEl.Text())
			} else if titleEl := s.Find("a[title]").First(); titleEl.Length() > 0 {
				if title, exists := titleEl.Attr("title"); exists {
					metadata.Title = title
				} else {
					metadata.Title = strings.TrimSpace(titleEl.Text())
				}
			}

			// Clean up title
			metadata.Title = normalizer.ParseSeriesTitle(metadata.Title)
			if metadata.Title == "" {
				return
			}

			// Extract cover image
			if imgEl := s.Find("img").First(); imgEl.Length() > 0 {
				if src, exists := imgEl.Attr("src"); exists {
					metadata.CoverImage = d.BuildURL(src)
				} else if dataSrc, exists := imgEl.Attr("data-src"); exists {
					metadata.CoverImage = d.BuildURL(dataSrc)
				} else if dataSrc, exists := imgEl.Attr("data-lazy-src"); exists {
					metadata.CoverImage = d.BuildURL(dataSrc)
				}
			}

			// Extract description if available
			if descEl := s.Find(".description, .entry-summary, p").First(); descEl.Length() > 0 {
				metadata.Description = strings.TrimSpace(descEl.Text())
				// Limit description length
				if len(metadata.Description) > 500 {
					metadata.Description = metadata.Description[:500] + "..."
				}
			}

			// Extract status if available
			if statusEl := s.Find(".status, .manga-status, .post-status").First(); statusEl.Length() > 0 {
				status := strings.ToLower(statusEl.Text())
				if strings.Contains(status, "ongoing") {
					metadata.Status = "ONGOING"
				} else if strings.Contains(status, "completed") {
					metadata.Status = "COMPLETED"
				} else if strings.Contains(status, "hiatus") {
					metadata.Status = "HIATUS"
				}
			}

			// Default values
			if metadata.Status == "" {
				metadata.Status = "UNKNOWN"
			}
			if metadata.Type == "" {
				metadata.Type = "MANGA"
			}

			series = append(series, metadata)
		})
	}

	if len(series) == 0 {
		return nil, fmt.Errorf("no series found on homepage")
	}

	log.Printf("DrakeAdapter: Parsed %d series from homepage", len(series))
	return series, nil
}

// GetSeriesMetadata fetches detailed metadata for a specific series
func (d *DrakeAdapter) GetSeriesMetadata(seriesURL string) (SeriesMetadata, error) {
	html, err := d.FetchHTML(seriesURL)
	if err != nil {
		return SeriesMetadata{}, fmt.Errorf("failed to fetch series page: %w", err)
	}

	doc, err := goquery.NewDocumentFromReader(strings.NewReader(html))
	if err != nil {
		return SeriesMetadata{}, fmt.Errorf("failed to parse HTML: %w", err)
	}

	var metadata SeriesMetadata

	// Extract title
	selectors := []string{
		"h1.post-title",
		"h1.manga-title",
		"h1.entry-title",
		"h1",
		".manga-info h1",
		".post-content h1",
	}

	for _, selector := range selectors {
		if el := doc.Find(selector).First(); el.Length() > 0 {
			metadata.Title = strings.TrimSpace(el.Text())
			break
		}
	}

	// Extract description
	for _, selector := range []string{
		".description__content",
		".summary__content",
		".manga-description",
		".post-content p",
		".entry-summary",
	} {
		if el := doc.Find(selector).First(); el.Length() > 0 {
			metadata.Description = strings.TrimSpace(el.Text())
			if metadata.Description != "" {
				break
			}
		}
	}

	// Extract cover image
	for _, selector := range []string{
		".manga-cover img",
		".summary_image img",
		".post-thumbnail img",
	} {
		if el := doc.Find(selector).First(); el.Length() > 0 {
			if src, exists := el.Attr("src"); exists {
				metadata.CoverImage = d.BuildURL(src)
				break
			}
		}
	}

	// Extract author
	for _, selector := range []string{
		".author-content",
		".manga-author",
	} {
		if el := doc.Find(selector).First(); el.Length() > 0 {
			metadata.Author = strings.TrimSpace(el.Text())
			if metadata.Author != "" {
				break
			}
		}
	}

	// Extract status
	for _, selector := range []string{
		".post-status",
		".manga-status",
		".status-content",
	} {
		if el := doc.Find(selector).First(); el.Length() > 0 {
			status := strings.ToLower(strings.TrimSpace(el.Text()))
			if strings.Contains(status, "ongoing") {
				metadata.Status = "ONGOING"
			} else if strings.Contains(status, "completed") {
				metadata.Status = "COMPLETED"
			} else if strings.Contains(status, "hiatus") {
				metadata.Status = "HIATUS"
			}
			break
		}
	}

	// Default values
	if metadata.Type == "" {
		metadata.Type = "MANGA"
	}

	return metadata, nil
}

// GetChapterPages fetches all pages for a specific chapter
func (d *DrakeAdapter) GetChapterPages(chapterURL string) ([]PageInfo, error) {
	html, err := d.FetchHTML(chapterURL)
	if err != nil {
		return nil, fmt.Errorf("failed to fetch chapter page: %w", err)
	}

	doc, err := goquery.NewDocumentFromReader(strings.NewReader(html))
	if err != nil {
		return nil, fmt.Errorf("failed to parse HTML: %w", err)
	}

	var pages []PageInfo

	// Common selectors for chapter reader images
	selectors := []string{
		".reading-content img",           // Madara theme
		".reader-area img",               // Generic reader
		"#reader img",                    // Simple reader
		".chapter-content img",           // Chapter container
		".post-content img",              // WordPress content
		".wp-block-image img",            // Gutenberg blocks
		".manga-reading img",             // Manga reading area
		".reader-images img",             // Reader images container
	}

	var foundImages *goquery.Selection
	for _, selector := range selectors {
		foundImages = doc.Find(selector)
		if foundImages.Length() > 0 {
			log.Printf("DrakeAdapter: Found %d pages using selector: %s", foundImages.Length(), selector)
			break
		}
	}

	if foundImages == nil || foundImages.Length() == 0 {
		// Fallback: find all images in the document
		foundImages = doc.Find("img[src*='uploads'], img[src*='manga'], img[src*='chapter']")
		log.Printf("DrakeAdapter: Fallback - found %d potential page images", foundImages.Length())
	}

	foundImages.Each(func(i int, s *goquery.Selection) {
		var imageURL string

		// Try different attributes for image source
		if src, exists := s.Attr("src"); exists {
			imageURL = src
		} else if dataSrc, exists := s.Attr("data-src"); exists {
			imageURL = dataSrc
		} else if dataSrc, exists := s.Attr("data-lazy-src"); exists {
			imageURL = dataSrc
		} else if srcset, exists := s.Attr("srcset"); exists {
			// Parse srcset (take the first URL)
			parts := strings.Fields(srcset)
			if len(parts) > 0 {
				imageURL = parts[0]
			}
		}

		// Skip tiny images (icons, etc.)
		if width, exists := s.Attr("width"); exists && width != "" {
			// Skip if explicitly very small
		}

		// Filter out non-page images
		if imageURL == "" || strings.Contains(imageURL, "icon") || strings.Contains(imageURL, "logo") {
			return
		}

		imageURL = d.BuildURL(imageURL)

		pages = append(pages, PageInfo{
			ImageURL:  imageURL,
			PageOrder: i + 1,
		})
	})

	if len(pages) == 0 {
		return nil, fmt.Errorf("no pages found for chapter: %s", chapterURL)
	}

	log.Printf("DrakeAdapter: Extracted %d pages from chapter", len(pages))
	return pages, nil
}

// GetSourceURL returns the base URL
func (d *DrakeAdapter) GetSourceURL() string {
	return d.BaseURL
}

// FindChapterList parses a series page to find chapter URLs
func (d *DrakeAdapter) FindChapterList(seriesURL string) ([]ChapterInfo, error) {
	html, err := d.FetchHTML(seriesURL)
	if err != nil {
		return nil, fmt.Errorf("failed to fetch series page: %w", err)
	}

	doc, err := goquery.NewDocumentFromReader(strings.NewReader(html))
	if err != nil {
		return nil, fmt.Errorf("failed to parse HTML: %w", err)
	}

	var chapters []ChapterInfo

	// Common selectors for chapter lists
	selectors := []string{
		".wp-manga-chapter",     // Madara theme
		".chapter-list li",      // Generic list
		".listing-chapters_wrap li", // Another pattern
		"ul.chapters li",        // Simple chapter list
	}

	var foundChapters *goquery.Selection
	for _, selector := range selectors {
		foundChapters = doc.Find(selector)
		if foundChapters.Length() > 0 {
			log.Printf("DrakeAdapter: Found %d chapters using selector: %s", foundChapters.Length(), selector)
			break
		}
	}

	if foundChapters == nil || foundChapters.Length() == 0 {
		return nil, fmt.Errorf("no chapters found in series page")
	}

	foundChapters.Each(func(i int, s *goquery.Selection) {
		// Find chapter link
		linkEl := s.Find("a").First()
		if linkEl.Length() == 0 {
			return
		}

		href, exists := linkEl.Attr("href")
		if !exists {
			return
		}

		// Parse chapter number from URL or text
		chapterNum, _ := normalizer.ExtractChapterFromURL(href)

		// Get chapter title from link text
		title := strings.TrimSpace(linkEl.Text())
		if title == "" {
			title = fmt.Sprintf("Chapter %d", chapterNum)
		}

		// Try to find release date
		var releaseDate time.Time
		if dateEl := s.Find(".chapter-release-date, .post-date, time").First(); dateEl.Length() > 0 {
			if datetime, exists := dateEl.Attr("datetime"); exists {
				releaseDate, _ = time.Parse(time.RFC3339, datetime)
			} else {
				// Try parsing common date formats
				dateStr := strings.TrimSpace(dateEl.Text())
				for _, layout := range []string{
					"January 2, 2006",
					"Jan 2, 2006",
					"2006-01-02",
					"02/01/2006",
				} {
					releaseDate, _ = time.Parse(layout, dateStr)
					if !releaseDate.IsZero() {
						break
					}
				}
			}
		}

		chapters = append(chapters, ChapterInfo{
			ChapterNumber: chapterNum,
			Title:         title,
			URL:           d.BuildURL(href),
			ReleaseDate:   releaseDate,
		})
	})

	return chapters, nil
}

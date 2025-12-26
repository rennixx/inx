package adapter

import (
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strings"
	"time"
)

// SeriesMetadata represents the normalized series information
type SeriesMetadata struct {
	ID              string
	Title           string
	AltTitles       []string
	Description     string
	CoverImage      string
	Author          string
	Status          string
	Type            string
	Genres          []string
	Year            *int
	OriginalLanguage string
}

// ChapterInfo represents chapter information
type ChapterInfo struct {
	ChapterNumber int
	Title         string
	URL           string
	ReleaseDate   time.Time
}

// PageInfo represents a page's information
type PageInfo struct {
	ImageURL  string
	PageOrder int
}

// PaginatedResult represents paginated data with metadata
type PaginatedResult struct {
	Data      []SeriesMetadata
	Total     int
	Limit     int
	Offset    int
}

// SourceAdapter defines the interface for all source adapters
type SourceAdapter interface {
	// GetLatestUpdates returns a list of recently updated series
	GetLatestUpdates() ([]SeriesMetadata, error)

	// GetSeriesPaginated returns a paginated list of series with filters
	GetSeriesPaginated(limit int, offset int, seriesType string) (PaginatedResult, error)

	// GetSeriesMetadata fetches detailed metadata for a specific series
	GetSeriesMetadata(seriesURL string) (SeriesMetadata, error)

	// GetChapterPages fetches all pages for a specific chapter
	GetChapterPages(chapterURL string) ([]PageInfo, error)

	// GetSourceURL returns the base URL of this source
	GetSourceURL() string
}

// BaseAdapter provides common functionality for all adapters
type BaseAdapter struct {
	BaseURL    string
	HTTPClient *http.Client
	UserAgent  string
}

// NewBaseAdapter creates a new base adapter with default settings
func NewBaseAdapter(baseURL string) *BaseAdapter {
	return &BaseAdapter{
		BaseURL: baseURL,
		HTTPClient: &http.Client{
			Timeout: 30 * time.Second,
			Transport: &http.Transport{
				MaxIdleConns:        100,
				MaxIdleConnsPerHost: 100,
				IdleConnTimeout:     90 * time.Second,
			},
		},
		UserAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
	}
}

// FetchHTML makes an HTTP request with proper headers to bypass bot detection
func (b *BaseAdapter) FetchHTML(targetURL string) (string, error) {
	_, err := url.Parse(targetURL)
	if err != nil {
		return "", fmt.Errorf("invalid URL: %w", err)
	}

	req, err := http.NewRequest("GET", targetURL, nil)
	if err != nil {
		return "", fmt.Errorf("failed to create request: %w", err)
	}

	// Set headers to mimic a browser
	req.Header.Set("User-Agent", b.UserAgent)
	req.Header.Set("Accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8")
	req.Header.Set("Accept-Language", "en-US,en;q=0.9")
	req.Header.Set("Accept-Encoding", "gzip, deflate, br")
	req.Header.Set("DNT", "1")
	req.Header.Set("Connection", "keep-alive")
	req.Header.Set("Upgrade-Insecure-Requests", "1")
	req.Header.Set("Sec-Fetch-Dest", "document")
	req.Header.Set("Sec-Fetch-Mode", "navigate")
	req.Header.Set("Sec-Fetch-Site", "none")
	req.Header.Set("Cache-Control", "max-age=0")

	// Set Referer to the source domain
	req.Header.Set("Referer", b.BaseURL+"/")

	resp, err := b.HTTPClient.Do(req)
	if err != nil {
		return "", fmt.Errorf("request failed: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return "", fmt.Errorf("unexpected status code: %d", resp.StatusCode)
	}

	// Handle gzip/deflate encoding
	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return "", fmt.Errorf("failed to read response: %w", err)
	}

	return string(body), nil
}

// BuildURL constructs a full URL from a path
func (b *BaseAdapter) BuildURL(path string) string {
	if strings.HasPrefix(path, "http") {
		return path
	}
	return b.BaseURL + path
}

// ExtractDomain extracts the domain from a URL for Referer spoofing
func ExtractDomain(rawURL string) string {
	parsed, err := url.Parse(rawURL)
	if err != nil {
		return ""
	}
	return parsed.Scheme + "://" + parsed.Host
}

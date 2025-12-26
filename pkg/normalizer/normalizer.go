package normalizer

import (
	"fmt"
	"regexp"
	"strconv"
	"strings"
)

// ParsedChapterInfo represents the normalized chapter information
type ParsedChapterInfo struct {
	Title       string
	ChapterNumber int
	Raw         string
}

var (
	// Regex patterns for chapter extraction
	chapterPatterns = []*regexp.Regexp{
		// Match "Ch.05" or "Ch.5" or "ch.5"
		regexp.MustCompile(`(?i)[Cc]h\.?\s*(\d+(?:\.\d+)?)`),
		// Match "Chapter 05" or "chapter 5"
		regexp.MustCompile(`(?i)[Cc]hapter\s*(\d+(?:\.\d+)?)`),
		// Match "#5" or "# 5"
		regexp.MustCompile(`#\s*(\d+(?:\.\d+)?)`),
		// Match "Ep.05" or "Ep.5" or "ep.5"
		regexp.MustCompile(`(?i)[Ee]p\.?\s*(\d+(?:\.\d+)?)`),
		// Match "Episode 05" or "episode 5"
		regexp.MustCompile(`(?i)[Ee]pisode\s*(\d+(?:\.\d+)?)`),
	}

	// Patterns to clean up titles
	cleanupPatterns = []*regexp.Regexp{
		regexp.MustCompile(`(?i)^\s*\[New\]\s*`),           // [New] prefix
		regexp.MustCompile(`(?i)^\s*\[Hot\]\s*`),           // [Hot] prefix
		regexp.MustCompile(`(?i)^\s*\[Update\]\s*`),       // [Update] prefix
		regexp.MustCompile(`(?i)\s*-\s*[Cc]h\.?\s*\d+.*$`), // Trailing " - Ch.5"
		regexp.MustCompile(`(?i)\s*-\s*[Cc]hapter\s*\d+.*$`), // Trailing " - Chapter 5"
		regexp.MustCompile(`(?i)\s*#\s*\d+.*$`),            // Trailing " #5"
		regexp.MustCompile(`(?i)\s*-\s*[Ee]p\.?\s*\d+.*$`), // Trailing " - Ep.5"
		regexp.MustCompile(`(?i)\s*-\s*[Ee]pisode\s*\d+.*$`), // Trailing " - Episode 5"
		regexp.MustCompile(`\s+`),                           // Multiple spaces
	}
)

// ParseChapterString parses a raw chapter string and extracts title and chapter number
func ParseChapterString(raw string) ParsedChapterInfo {
	raw = strings.TrimSpace(raw)

	// Try to extract chapter number
	var chapterNumber float64
	var chapterStr string

	for _, pattern := range chapterPatterns {
		matches := pattern.FindStringSubmatch(raw)
		if len(matches) > 1 {
			chapterStr = matches[1]
			if num, err := strconv.ParseFloat(chapterStr, 64); err == nil {
				chapterNumber = num
				break
			}
		}
	}

	// Clean up the title by removing chapter info and prefixes
	title := raw
	for _, pattern := range cleanupPatterns {
		title = pattern.ReplaceAllString(title, " ")
	}
	title = strings.TrimSpace(title)

	// If we couldn't extract a clean title, use the original without brackets
	if title == "" {
		title = raw
		// Remove bracket prefixes
		title = regexp.MustCompile(`(?i)^\s*\[([^\]]+)\]\s*`).ReplaceAllString(title, "")
		title = strings.TrimSpace(title)
	}

	return ParsedChapterInfo{
		Title:         title,
		ChapterNumber: int(chapterNumber),
		Raw:           raw,
	}
}

// ParseSeriesTitle extracts and cleans a series title from various formats
func ParseSeriesTitle(raw string) string {
	raw = strings.TrimSpace(raw)

	// Remove common prefixes
	cleaned := regexp.MustCompile(`(?i)^(?:Read|Reading)\s+`).ReplaceAllString(raw, "")
	cleaned = regexp.MustCompile(`(?i)^\s*\[([^\]]+)\]\s*`).ReplaceAllString(cleaned, "")

	// Remove trailing chapter info
	cleaned = cleanupPatterns[3].ReplaceAllString(cleaned, "")   // - Ch.X
	cleaned = cleanupPatterns[4].ReplaceAllString(cleaned, "")   // - Chapter X
	cleaned = cleanupPatterns[7].ReplaceAllString(cleaned, "")   // - Ep.X
	cleaned = cleanupPatterns[8].ReplaceAllString(cleaned, "")   // - Episode X

	cleaned = strings.TrimSpace(cleaned)
	return cleaned
}

// FormatChapterTitle creates a standardized chapter title
func FormatChapterTitle(seriesTitle string, chapterNumber int) string {
	return fmt.Sprintf("%s - Chapter %d", seriesTitle, chapterNumber)
}

// ExtractChapterFromURL attempts to extract chapter number from URL
// Example: "https://example.com/manga-name/chapter-5" -> 5
func ExtractChapterFromURL(urlStr string) (int, error) {
	// Match common URL patterns
	patterns := []*regexp.Regexp{
		regexp.MustCompile(`(?:/chapter-|/ch\.?|/chapter)(\d+)`),
		regexp.MustCompile(`/(\d+)/?$`),
	}

	for _, pattern := range patterns {
		matches := pattern.FindStringSubmatch(urlStr)
		if len(matches) > 1 {
			num, err := strconv.Atoi(matches[1])
			if err == nil {
				return num, nil
			}
		}
	}

	return 0, fmt.Errorf("no chapter number found in URL")
}

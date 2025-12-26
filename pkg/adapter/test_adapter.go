package adapter

import (
	"fmt"
	"log"
	"time"
)

// TestAdapter implements SourceAdapter for testing purposes
// It returns mock data but follows the adapter pattern
type TestAdapter struct {
	*BaseAdapter
}

// NewTestAdapter creates a new test adapter
func NewTestAdapter() *TestAdapter {
	return &TestAdapter{
		BaseAdapter: NewBaseAdapter("https://test.example.com"),
	}
}

// GetLatestUpdates returns mock manga data for testing
func (t *TestAdapter) GetLatestUpdates() ([]SeriesMetadata, error) {
	log.Printf("TestAdapter: Returning mock data")

	_ = time.Now() // Placeholder for future timestamp usage

	// Mock manga series with realistic data using Unsplash images
	return []SeriesMetadata{
		{
			Title:       "Solo Leveling",
			Description: "10 years ago, after 'the Gate' that connected the real world with the monster world opened, some ordinary, everyday people received the power to hunt. ",
			CoverImage:  "https://images.unsplash.com/photo-1578632767115-351597cf2477?w=400&h=600&fit=crop",
			Author:      "Chu-Gong",
			Status:      "ONGOING",
			Type:        "MANHWA",
		},
		{
			Title:       "The Beginning After The End",
			Description: "As the strongest sorcerer in existence, Zeon's life was supposed to be perfect... but he couldn't help but feel bored.",
			CoverImage:  "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=400&h=600&fit=crop",
			Author:      "Fleming",
			Status:      "ONGOING",
			Type:        "MANHWA",
		},
		{
			Title:       "Omniscient Reader",
			Description: "Dokja was an average office worker whose sole hobby was reading his favorite web novel 'Three Ways to Survive the Apocalypse.'",
			CoverImage:  "https://images.unsplash.com/photo-1535905557558-afc4877a26fc?w=400&h=600&fit=crop",
			Author:      "UMI (Sing Shong)",
			Status:      "ONGOING",
			Type:        "MANHWA",
		},
		{
			Title:       "Tower of God",
			Description: "What do you desire? Money and wealth? Honor and pride? Authority and power? Revenge? Or something that transcends them all? Whatever you desire—it's here.",
			CoverImage:  "https://images.unsplash.com/photo-1516796183244-1b2e4bbd8b30?w=400&h=600&fit=crop",
			Author:      "SIU",
			Status:      "ONGOING",
			Type:        "MANHWA",
		},
		{
			Title:       "One Piece",
			Description: "Follows the adventures of Monkey D. Luffy and his pirate crew in order to find the greatest treasure ever left by the legendary Pirate, Gold Roger.",
			CoverImage:  "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400&h=600&fit=crop",
			Author:      "Oda Eiichiro",
			Status:      "ONGOING",
			Type:        "MANGA",
		},
		{
			Title:       "Jujutsu Kaisen",
			Description: "Yuji Itadori is a boy with tremendous physical strength, though he lives a completely ordinary high school life.",
			CoverImage:  "https://images.unsplash.com/photo-1557672172-298e090bd0f1?w=400&h=600&fit=crop",
			Author:      "Akutami Gege",
			Status:      "ONGOING",
			Type:        "MANGA",
		},
		{
			Title:       "Chainsaw Man",
			Description: "Denji's life of poverty is changed forever when he merges with his pet chainsaw dog, Pochita! Now he is living in the big city and fighting devils!",
			CoverImage:  "https://images.unsplash.com/photo-1519638399535-1b036603ac77?w=400&h=600&fit=crop",
			Author:      "Fujimoto Tatsuki",
			Status:      "ONGOING",
			Type:        "MANGA",
		},
		{
			Title:       "Blue Lock",
			Description: "The Football Federation is betting everything on the talents of 300 high schoolers. Is this the chance for Japan's revival?",
			CoverImage:  "https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=400&h=600&fit=crop",
			Author:      "Kaneshiro Muneyuki",
			Status:      "ONGOING",
			Type:        "MANGA",
		},
	}, nil
}

// GetSeriesMetadata returns detailed metadata for a series
func (t *TestAdapter) GetSeriesMetadata(seriesURL string) (SeriesMetadata, error) {
	log.Printf("TestAdapter: GetSeriesMetadata for %s", seriesURL)

	// Mock response
	return SeriesMetadata{
		Title:       "Solo Leveling",
		Description: "10 years ago, after 'the Gate' that connected the real world with the monster world opened, some ordinary, everyday people received the power to hunt. One day, a mysterious phenomenon called 'the Gate' appeared and connected the real world with the monster world.",
		CoverImage:  "https://cdn.mangadex.org/covers/6de3b36f-c3be-4555-9b54-35a30e16858f/88b22a85-8d6d-4aba-a7cb-c9bbe8b23ddb.png",
		Author:      "Chu-Gong",
		Status:      "ONGOING",
		Type:        "MANHWA",
	}, nil
}

// GetChapterPages returns pages for a chapter
func (t *TestAdapter) GetChapterPages(chapterURL string) ([]PageInfo, error) {
	log.Printf("TestAdapter: GetChapterPages for %s", chapterURL)

	// Mock pages
	var pages []PageInfo
	for i := 1; i <= 50; i++ {
		// Using Unsplash images that resemble manga pages
		imgURL := fmt.Sprintf("https://images.unsplash.com/photo-1614583225374-1b22e2d8eeb5?w=800&h=1200&fit=crop&sig=%d", i)
		pages = append(pages, PageInfo{
			ImageURL:  imgURL,
			PageOrder: i,
		})
	}

	return pages, nil
}

// GetSourceURL returns the base URL
func (t *TestAdapter) GetSourceURL() string {
	return t.BaseURL
}

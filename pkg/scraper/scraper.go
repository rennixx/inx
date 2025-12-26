package scraper

import "time"

// Title represents a trending title/item
type Title struct {
	ID               string    `json:"id"`
	Title            string    `json:"title"`
	AltTitles        []string  `json:"altTitles,omitempty"`
	CoverImage       string    `json:"coverImage"`
	Description      string    `json:"description,omitempty"`
	Type             string    `json:"type"`
	Status           string    `json:"status"`
	Genres           []string  `json:"genres,omitempty"`
	Year             *int      `json:"year,omitempty"`
	OriginalLanguage string    `json:"originalLanguage,omitempty"`
	UpdatedAt        time.Time `json:"updatedAt"`
}

// ReadEvent tracks a single read event
type ReadEvent struct {
	SeriesID   string    `json:"seriesId"`
	ChapterID  string    `json:"chapterId"`
	Timestamp  time.Time `json:"timestamp"`
}

// SeriesStats tracks statistics for a series
type SeriesStats struct {
	SeriesID      string    `json:"seriesId"`
	TotalReads    int       `json:"totalReads"`
	LastReadAt    time.Time `json:"lastReadAt"`
}

// PopularSeries extends Title with popularity metrics
type PopularSeries struct {
	Title
	ReadCount    int       `json:"readCount"`
	LastReadAt   time.Time `json:"lastReadAt"`
}

// Service defines the scraper service interface
type Service interface {
	GetTrendingTitles() []Title
	GetTitleByID(id string) (*Title, bool)
}

// MockService implements the scraper service with mock data
type MockService struct {
	titles []Title
}

// NewMockService creates a new mock scraper service with sample data
func NewMockService() *MockService {
	return &MockService{
		titles: []Title{
			{
				ID:         "1",
				Title:      "Neon Dreams",
				CoverImage: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=400&h=600&fit=crop",
				Type:       "MANHWA",
				Status:     "ONGOING",
				UpdatedAt:  time.Now().Add(-2 * time.Hour),
			},
			{
				ID:         "2",
				Title:      "Digital Horizons",
				CoverImage: "https://images.unsplash.com/photo-1634017839464-5c339bbe3c7c?w=400&h=600&fit=crop",
				Type:       "MANGA",
				Status:     "COMPLETED",
				UpdatedAt:  time.Now().Add(-4 * time.Hour),
			},
			{
				ID:         "3",
				Title:      "Midnight Protocol",
				CoverImage: "https://images.unsplash.com/photo-1614728263952-84ea256f9679?w=400&h=600&fit=crop",
				Type:       "MANHWA",
				Status:     "ONGOING",
				UpdatedAt:  time.Now().Add(-6 * time.Hour),
			},
			{
				ID:         "4",
				Title:      "Cyber Symphony",
				CoverImage: "https://images.unsplash.com/photo-1633511090164-b43840ea1607?w=400&h=600&fit=crop",
				Type:       "MANHUA",
				Status:     "HIATUS",
				UpdatedAt:  time.Now().Add(-8 * time.Hour),
			},
			{
				ID:         "5",
				Title:      "Velvet Echoes",
				CoverImage: "https://images.unsplash.com/photo-1614850523459-c2f4c699c52e?w=400&h=600&fit=crop",
				Type:       "MANGA",
				Status:     "ONGOING",
				UpdatedAt:  time.Now().Add(-12 * time.Hour),
			},
			{
				ID:         "6",
				Title:      "Starlight Protocol",
				CoverImage: "https://images.unsplash.com/photo-1550684376-efcbd6e3f031?w=400&h=600&fit=crop",
				Type:       "MANHWA",
				Status:     "COMPLETED",
				UpdatedAt:  time.Now().Add(-18 * time.Hour),
			},
			{
				ID:         "7",
				Title:      "Quantum Dreams",
				CoverImage: "https://images.unsplash.com/photo-1635322966219-b75ed372eb01?w=400&h=600&fit=crop",
				Type:       "MANHUA",
				Status:     "ONGOING",
				UpdatedAt:  time.Now().Add(-24 * time.Hour),
			},
			{
				ID:         "8",
				Title:      "Abyssal Echo",
				CoverImage: "https://images.unsplash.com/photo-1620641788421-7a1c342ea42e?w=400&h=600&fit=crop",
				Type:       "MANGA",
				Status:     "ONGOING",
				UpdatedAt:  time.Now().Add(-36 * time.Hour),
			},
		},
	}
}

// GetTrendingTitles returns all mock trending titles
func (s *MockService) GetTrendingTitles() []Title {
	return s.titles
}

// GetTitleByID returns a specific title by ID
func (s *MockService) GetTitleByID(id string) (*Title, bool) {
	for _, title := range s.titles {
		if title.ID == id {
			return &title, true
		}
	}
	return nil, false
}

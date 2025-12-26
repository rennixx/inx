package adapter

import (
	"context"
	"fmt"
	"math"
	"math/rand"
	"net/http"
	"time"
)

// RetryableFunc represents a function that can be retried
type RetryableFunc func() (*http.Response, error)

// BackoffStrategy defines the backoff strategy for retries
type BackoffStrategy interface {
	NextBackoff(retry int) time.Duration
	ShouldRetry(resp *http.Response, err error) bool
}

// ExponentialBackoff implements exponential backoff with jitter
type ExponentialBackoff struct {
	BaseDelay    time.Duration
	MaxDelay     time.Duration
	MaxRetries   int
	Multiplier   float64
	Jitter       bool
	RetryOn429   bool
	RetryOn5xx   bool
}

// NewExponentialBackoff creates a new exponential backoff strategy
func NewExponentialBackoff() *ExponentialBackoff {
	return &ExponentialBackoff{
		BaseDelay:  1 * time.Second,
		MaxDelay:   60 * time.Second,
		MaxRetries: 5,
		Multiplier: 2.0,
		Jitter:     true,
		RetryOn429: true,
		RetryOn5xx: true,
	}
}

// NextBackoff calculates the delay before the next retry
func (eb *ExponentialBackoff) NextBackoff(retry int) time.Duration {
	if retry == 0 {
		return 0
	}

	// Calculate exponential delay: base * (multiplier ^ retry)
	delay := float64(eb.BaseDelay) * math.Pow(eb.Multiplier, float64(retry))

	// Apply jitter to prevent thundering herd
	if eb.Jitter {
		// Add random jitter: +/- 25% of the delay
		jitterRange := delay * 0.25
		delay = delay - jitterRange + (rand.Float64() * 2 * jitterRange)
	}

	// Cap at max delay
	if delay > float64(eb.MaxDelay) {
		delay = float64(eb.MaxDelay)
	}

	return time.Duration(delay)
}

// ShouldRetry determines if the request should be retried
func (eb *ExponentialBackoff) ShouldRetry(resp *http.Response, err error) bool {
	// Retry on network errors
	if err != nil {
		return true
	}

	// Retry on 429 Too Many Requests
	if eb.RetryOn429 && resp.StatusCode == http.StatusTooManyRequests {
		return true
	}

	// Retry on 5xx server errors
	if eb.RetryOn5xx && resp.StatusCode >= 500 && resp.StatusCode < 600 {
		return true
	}

	return false
}

// ExecuteWithRetry executes a function with retry logic using the backoff strategy
func ExecuteWithRetry(ctx context.Context, fn RetryableFunc, strategy BackoffStrategy) (*http.Response, error) {
	var lastErr error
	var lastResp *http.Response

	for retry := 0; retry <= strategy.(*ExponentialBackoff).MaxRetries; retry++ {
		// Check for context cancellation
		if ctx.Err() != nil {
			return nil, fmt.Errorf("context canceled: %w", ctx.Err())
		}

		// Wait before retry (not on first attempt)
		if delay := strategy.NextBackoff(retry); delay > 0 {
			select {
			case <-ctx.Done():
				return nil, fmt.Errorf("context canceled during backoff: %w", ctx.Err())
			case <-time.After(delay):
			}
		}

		// Execute the function
		resp, err := fn()
		if err == nil && resp != nil {
			// Check if we should retry based on response
			if !strategy.ShouldRetry(resp, nil) {
				return resp, nil
			}
			resp.Body.Close()
		} else if err != nil {
			// Store error for potential retry
			lastErr = err
			// Check if we should retry on this error
			if !strategy.ShouldRetry(nil, err) {
				return nil, fmt.Errorf("non-retryable error: %w", err)
			}
		}

		lastResp = resp
	}

	// All retries exhausted
	if lastErr != nil {
		return nil, fmt.Errorf("max retries exceeded: %w", lastErr)
	}

	return nil, fmt.Errorf("max retries exceeded, last status: %d", lastResp.StatusCode)
}

// LinearBackoff implements linear backoff (constant delay between retries)
type LinearBackoff struct {
	Delay      time.Duration
	MaxRetries int
	RetryOn429 bool
	RetryOn5xx bool
}

// NewLinearBackoff creates a new linear backoff strategy
func NewLinearBackoff(delay time.Duration, maxRetries int) *LinearBackoff {
	return &LinearBackoff{
		Delay:      delay,
		MaxRetries: maxRetries,
		RetryOn429: true,
		RetryOn5xx: true,
	}
}

// NextBackoff returns the constant delay
func (lb *LinearBackoff) NextBackoff(retry int) time.Duration {
	if retry == 0 {
		return 0
	}
	return lb.Delay
}

// ShouldRetry determines if the request should be retried
func (lb *LinearBackoff) ShouldRetry(resp *http.Response, err error) bool {
	if err != nil {
		return true
	}

	if lb.RetryOn429 && resp.StatusCode == http.StatusTooManyRequests {
		return true
	}

	if lb.RetryOn5xx && resp.StatusCode >= 500 && resp.StatusCode < 600 {
		return true
	}

	return false
}

// ExecuteWithRetry executes a function with retry logic using linear backoff
func ExecuteWithRetryLinear(ctx context.Context, fn RetryableFunc, strategy *LinearBackoff) (*http.Response, error) {
	var lastErr error

	for retry := 0; retry <= strategy.MaxRetries; retry++ {
		if ctx.Err() != nil {
			return nil, ctx.Err()
		}

		if delay := strategy.NextBackoff(retry); delay > 0 {
			select {
			case <-ctx.Done():
				return nil, ctx.Err()
			case <-time.After(delay):
			}
		}

		resp, err := fn()
		if err == nil && resp != nil {
			if !strategy.ShouldRetry(resp, nil) {
				return resp, nil
			}
			resp.Body.Close()
		} else if err != nil {
			lastErr = err
			if !strategy.ShouldRetry(nil, err) {
				return nil, err
			}
		}
	}

	return nil, fmt.Errorf("max retries exceeded: %w", lastErr)
}

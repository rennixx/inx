package proxy

import (
	"fmt"
	"net/url"
	"strings"
	"time"

	"github.com/gofiber/fiber/v2"
	"github.com/valyala/fasthttp"
)

// Handler handles image proxy requests using fasthttp for maximum throughput
func Handler(c *fiber.Ctx) error {
	// Get the target URL from query params
	targetURL := c.Query("url")
	if targetURL == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error": "Missing url parameter",
		})
	}

	// Validate URL format
	parsedURL, err := url.Parse(targetURL)
	if err != nil || parsedURL.Scheme == "" || parsedURL.Host == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error": "Invalid url format",
		})
	}

	// Only allow HTTP/HTTPS protocols
	if parsedURL.Scheme != "http" && parsedURL.Scheme != "https" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error": "Only http and https protocols are allowed",
		})
	}

	// Create fasthttp request
	req := fasthttp.AcquireRequest()
	defer fasthttp.ReleaseRequest(req)

	req.SetRequestURI(targetURL)
	req.Header.SetMethod(fiber.MethodGet)

	// Set headers to mimic a browser
	req.Header.Set("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36")
	req.Header.Set("Referer", parsedURL.Scheme+"://"+parsedURL.Host+"/")
	req.Header.Set("Accept", "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8")
	req.Header.Set("Accept-Language", "en-US,en;q=0.9")
	req.Header.Set("Sec-Fetch-Dest", "image")
	req.Header.Set("Sec-Fetch-Mode", "no-cors")
	req.Header.Set("Sec-Fetch-Site", "cross-site")
	// Don't set Accept-Encoding - let fasthttp handle compression automatically

	// Create fasthttp response
	resp := fasthttp.AcquireResponse()
	defer fasthttp.ReleaseResponse(resp)

	// Set timeout for the request
	client := &fasthttp.Client{
		ReadTimeout:  10 * time.Second,
		WriteTimeout: 10 * time.Second,
		MaxConnsPerHost: 100,
	}

	// Perform the request
	if err := client.Do(req, resp); err != nil {
		fmt.Printf("Proxy error fetching %s: %v\n", targetURL, err)
		return c.Status(fiber.StatusBadGateway).JSON(fiber.Map{
			"error": "Failed to fetch image",
			"url":   targetURL,
		})
	}

	// Check response status
	if resp.StatusCode() != fiber.StatusOK {
		fmt.Printf("Upstream error for %s: status %d\n", targetURL, resp.StatusCode())
		return c.Status(fiber.StatusBadGateway).JSON(fiber.Map{
			"error": fmt.Sprintf("Upstream returned status %d", resp.StatusCode()),
			"url":   targetURL,
		})
	}

	// Verify the response is an image
	contentType := string(resp.Header.Peek("Content-Type"))
	if !strings.HasPrefix(contentType, "image/") {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error": "URL does not point to an image",
		})
	}

	// Set response headers for streaming with Cloudflare-friendly caching
	c.Set("Content-Type", contentType)
	c.Set("Content-Length", string(resp.Header.Peek("Content-Length")))

	// Cache for 24 hours (86400 seconds) with stale-while-revalidate
	c.Set("Cache-Control", "public, max-age=86400, stale-while-revalidate=3600, stale-if-error=86400")

	// Pass through ETag and Last-Modified for cache validation
	if etag := resp.Header.Peek("ETag"); len(etag) > 0 {
		c.Set("ETag", string(etag))
	}
	if lastModified := resp.Header.Peek("Last-Modified"); len(lastModified) > 0 {
		c.Set("Last-Modified", string(lastModified))
	}

	// CORS headers for CDN caching
	c.Set("Access-Control-Allow-Origin", "*")
	c.Set("Access-Control-Allow-Methods", "GET")
	c.Set("X-Content-Type-Options", "nosniff")

	// Handle Content-Encoding for compressed responses
	if encoding := resp.Header.Peek("Content-Encoding"); len(encoding) > 0 {
		c.Set("Content-Encoding", string(encoding))
	}

	// Stream the image body directly
	return c.Send(resp.Body())
}

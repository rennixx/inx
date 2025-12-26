package worker

import (
	"context"
	"fmt"
	"sync"
	"sync/atomic"
)

// Job represents a unit of work to be processed
type Job interface {
	Execute(ctx context.Context) error
	ID() string
}

// Result represents the outcome of a job execution
type Result struct {
	JobID  string
	Error  error
	Output interface{}
}

// WorkerPool manages a pool of goroutines to process jobs concurrently
type WorkerPool struct {
	maxWorkers   int
	jobQueue     chan Job
	results      chan Result
	wg           sync.WaitGroup
	ctx          context.Context
	cancel       context.CancelFunc
	jobsTotal    atomic.Int64
	jobsDone     atomic.Int64
}

// NewWorkerPool creates a new worker pool with the specified number of workers
func NewWorkerPool(maxWorkers int, queueSize int) *WorkerPool {
	ctx, cancel := context.WithCancel(context.Background())

	return &WorkerPool{
		maxWorkers: maxWorkers,
		jobQueue:   make(chan Job, queueSize),
		results:    make(chan Result, queueSize),
		ctx:        ctx,
		cancel:     cancel,
	}
}

// Start begins processing jobs with the worker pool
func (wp *WorkerPool) Start() {
	for i := 0; i < wp.maxWorkers; i++ {
		wp.wg.Add(1)
		go wp.worker(i)
	}
}

// worker processes jobs from the job queue
func (wp *WorkerPool) worker(id int) {
	defer wp.wg.Done()

	for {
		select {
		case <-wp.ctx.Done():
			return
		case job, ok := <-wp.jobQueue:
			if !ok {
				return
			}

			// Execute the job
			err := job.Execute(wp.ctx)

			// Send result
			wp.results <- Result{
				JobID:  job.ID(),
				Error:  err,
				Output: nil,
			}

			wp.jobsDone.Add(1)
		}
	}
}

// Submit adds a job to the work queue
// Returns false if the queue is full
func (wp *WorkerPool) Submit(job Job) bool {
	wp.jobsTotal.Add(1)
	select {
	case wp.jobQueue <- job:
		return true
	default:
		wp.jobsDone.Add(1)
		return false
	}
}

// Results returns a read-only channel for job results
func (wp *WorkerPool) Results() <-chan Result {
	return wp.results
}

// Close closes the job queue and waits for all workers to finish
func (wp *WorkerPool) Close() {
	close(wp.jobQueue)
	wp.wg.Wait()
	close(wp.results)
}

// Stop gracefully shuts down the worker pool
func (wp *WorkerPool) Stop() {
	wp.cancel()
	wp.Close()
}

// Progress returns the current progress as a fraction (0.0 to 1.0)
func (wp *WorkerPool) Progress() float64 {
	total := wp.jobsTotal.Load()
	done := wp.jobsDone.Load()
	if total == 0 {
		return 0
	}
	return float64(done) / float64(total)
}

// Stats returns current worker pool statistics
func (wp *WorkerPool) Stats() PoolStats {
	return PoolStats{
		TotalJobs:   wp.jobsTotal.Load(),
		JobsDone:    wp.jobsDone.Load(),
		JobsPending: wp.jobsTotal.Load() - wp.jobsDone.Load(),
		Workers:     wp.maxWorkers,
	}
}

// PoolStats represents worker pool statistics
type PoolStats struct {
	TotalJobs   int64
	JobsDone    int64
	JobsPending int64
	Workers     int
}

// String returns a string representation of the stats
func (s PoolStats) String() string {
	return fmt.Sprintf("Workers: %d | Jobs: %d/%d | Pending: %d",
		s.Workers, s.JobsDone, s.TotalJobs, s.JobsPending)
}

import { useState, useEffect, useRef, useCallback } from 'react';
import { nextTryIn } from '@/utils/nextTryIn';

/**
 * Custom hook for infinite scroll pagination
 * @param {Function} fetchFunction - Async function that fetches data. Should accept (page, limit) and return {result, pagination}
 * @param {number} limit - Items per page (default: 10)
 */
export const useInfiniteScroll = (fetchFunction, limit = 10, initialData = null) => {
  const [data, setData] = useState(initialData?.result || []);
  const [page, setPage] = useState(initialData?.result?.length ? initialData.pagination?.currentPage || 1 : 0); // the last page loaded, 0 = none yet
  const [failures, setFailures] = useState(0); // in a row
  const [isLoading, setIsLoading] = useState(false);
  const [hasMore, setHasMore] = useState(
    initialData?.pagination
      ? (initialData.pagination.currentPage < (initialData.pagination.totalPage || 1))
      : true
  );
  const [error, setError] = useState(null);
  const observerTarget = useRef(null);
  const initialFetchDone = useRef(Boolean(initialData?.result && initialData.result.length > 0));

  // In-flight request lock and latest state refs to prevent concurrent duplicate calls and stale closures
  const isFetchingRef = useRef(false);
  const pageRef = useRef(page);
  const hasMoreRef = useRef(hasMore);

  // Fetch data for current page with in-flight locking and ID deduplication
  const fetchData = useCallback(async (pageNum) => {
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;
    setIsLoading(true);

    try {
      const response = await fetchFunction(pageNum, limit);
      setError(null);
      setFailures(0);
      
      if (response && response.result && response.pagination) {
        setData(prev => {
          if (pageNum === 1) return response.result;
          const existingIds = new Set(prev.map(item => item?.id));
          const uniqueNew = response.result.filter(item => item && !existingIds.has(item.id));
          return [...prev, ...uniqueNew];
        });
        
        // Check if there are more pages
        const totalPages = response.pagination.totalPage || 1;
        const nextHasMore = pageNum < totalPages;
        setHasMore(nextHasMore);
        hasMoreRef.current = nextHasMore;
        setPage(pageNum);
        pageRef.current = pageNum;
      }
    } catch (err) {
      console.error('Error fetching data:', err);
      setError(err.message || 'Failed to fetch data');
      setFailures(n => n + 1);
    } finally {
      isFetchingRef.current = false;
      setIsLoading(false);
    }
  }, [fetchFunction, limit]);

  // Fetch all remaining pages for comprehensive search scope
  const fetchAllRemaining = useCallback(async () => {
    if (isFetchingRef.current || !hasMoreRef.current) return;
    isFetchingRef.current = true;
    setIsLoading(true);

    try {
      let currentPageNum = pageRef.current + 1;
      let keepFetching = true;

      while (keepFetching) {
        const response = await fetchFunction(currentPageNum, limit);
        setError(null);
        setFailures(0);
        if (response?.result && response?.pagination) {
          setData(prev => {
            const existingIds = new Set(prev.map(item => item?.id));
            const uniqueNew = response.result.filter(item => item && !existingIds.has(item.id));
            return [...prev, ...uniqueNew];
          });

          const totalPages = response.pagination.totalPage || 1;
          if (currentPageNum >= totalPages || response.result.length === 0) {
            keepFetching = false;
            setHasMore(false);
            hasMoreRef.current = false;
            setPage(totalPages);
            pageRef.current = totalPages;
          } else {
            currentPageNum += 1;
          }
        } else {
          keepFetching = false;
        }
      }
    } catch (err) {
      console.error('Error fetching all remaining items:', err);
      setError(err.message || 'Failed to fetch all items');
      setFailures(n => n + 1);
    } finally {
      isFetchingRef.current = false;
      setIsLoading(false);
    }
  }, [fetchFunction, limit]);

  // Initial fetch
  useEffect(() => {
    if (!initialFetchDone.current) {
      initialFetchDone.current = true;
      fetchData(1);
    }
  }, [fetchData]);

  // Intersection Observer for infinite scroll
  useEffect(() => {
    const observer = new IntersectionObserver(
      entries => {
        if (entries[0].isIntersecting && hasMore && !isLoading && !isFetchingRef.current) {
          fetchData(page + 1);
        }
      },
      // Start 800px before the end: new items must be in place before the footer scrolls into view, or they push it down (layout shift)
      { rootMargin: "0px 0px 800px 0px", threshold: 0.1 }
    );

    // After a failure it waits before asking again, and stops after a few: then only retry() asks
    const wait = nextTryIn(failures);
    const timer = wait === null ? null : setTimeout(() => {
      if (observerTarget.current) observer.observe(observerTarget.current);
    }, wait);

    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, [page, hasMore, isLoading, failures, fetchData]);

  // Reset function to fetch fresh data
  const reset = useCallback(() => {
    setData([]);
    setPage(0);
    pageRef.current = 0;
    setHasMore(true);
    hasMoreRef.current = true;
    setError(null);
    setFailures(0);
    fetchData(1);
  }, [fetchData]);

  const retry = useCallback(() => fetchData(pageRef.current + 1), [fetchData]);

  return {
    data,
    isLoading,
    hasMore,
    error,
    observerTarget,
    reset,
    retry,
    stopped: nextTryIn(failures) === null, // gave up asking by itself
    page,
    fetchAllRemaining,
  };
};

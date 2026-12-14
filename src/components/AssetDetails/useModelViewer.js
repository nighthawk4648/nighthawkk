import { useEffect, useState, useMemo, useRef } from "react";
import { optimizedImageUrl, getOriginalImageUrl } from "@/utils/imageUrl";

export function useModelViewer(images) {
  const [shaderMode, setShaderMode] = useState("beauty"); // "beauty" | "clay" | "wireframe"
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [isAngleLoading, setIsAngleLoading] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [panPosition, setPanPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [isFullscreen, setIsFullscreen] = useState(false);
  const touchStartRef = useRef({ x: 0, y: 0 });

  // Unified angle switching handler with loading state and zoom reset
  const switchAngle = (newIndex) => {
    if (newIndex === activeImageIndex || newIndex < 0 || newIndex >= images.length) return;
    setIsAngleLoading(true);
    setActiveImageIndex(newIndex);
    setZoomLevel(1);
    setPanPosition({ x: 0, y: 0 });
  };

  // Camera angle navigation (Left / Right)
  const handlePrevAngle = (e) => {
    e?.stopPropagation();
    const prevIdx = activeImageIndex > 0 ? activeImageIndex - 1 : images.length - 1;
    switchAngle(prevIdx);
  };

  const handleNextAngle = (e) => {
    e?.stopPropagation();
    const nextIdx = activeImageIndex < images.length - 1 ? activeImageIndex + 1 : 0;
    switchAngle(nextIdx);
  };

  // Idle-Time Background Preloader for remaining camera angles (Choice 4 - Hybrid)
  useEffect(() => {
    if (typeof window === "undefined" || images.length <= 1) return;

    const preloadRemainingAngles = () => {
      const screenWidth = window.innerWidth;
      const targetWidth = screenWidth < 640 ? 640 : screenWidth < 1024 ? 828 : 1080;

      images.slice(1).forEach((item) => {
        if (!item?.image) return;
        const rawUrl = getOriginalImageUrl(item.image);
        if (!rawUrl) return;

        const preloadedImg = new window.Image();
        preloadedImg.src = optimizedImageUrl(rawUrl, targetWidth);
      });
    };

    if ("requestIdleCallback" in window) {
      const idleHandle = window.requestIdleCallback(preloadRemainingAngles, { timeout: 2500 });
      return () => window.cancelIdleCallback(idleHandle);
    } else {
      const timer = setTimeout(preloadRemainingAngles, 1000);
      return () => clearTimeout(timer);
    }
  }, [images]);

  // Safety fallback: dismiss loading pill if network hangs
  useEffect(() => {
    if (!isAngleLoading) return;
    const safetyTimer = setTimeout(() => {
      setIsAngleLoading(false);
    }, 3500);
    return () => clearTimeout(safetyTimer);
  }, [isAngleLoading, activeImageIndex]);

  // Zoom handlers (1x to 3x)
  const handleZoomChange = (delta) => {
    setZoomLevel((prev) => {
      const next = Math.min(Math.max(Number((prev + delta).toFixed(1)), 1), 3);
      if (next === 1) setPanPosition({ x: 0, y: 0 });
      return next;
    });
  };

  const handleResetZoom = (e) => {
    e?.stopPropagation();
    setZoomLevel(1);
    setPanPosition({ x: 0, y: 0 });
  };

  // Drag-to-pan handlers
  const handleMouseDown = (e) => {
    if (zoomLevel <= 1) return;
    setIsDragging(true);
    setDragStart({ x: e.clientX - panPosition.x, y: e.clientY - panPosition.y });
  };

  const handleMouseMove = (e) => {
    if (!isDragging || zoomLevel <= 1) return;
    setPanPosition({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Touch handlers for mobile (drag-pan when zoomed, swipe-angle when 1x)
  const handleTouchStart = (e) => {
    if (!e.touches[0]) return;
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
    };
    if (zoomLevel <= 1) return;
    setIsDragging(true);
    setDragStart({
      x: e.touches[0].clientX - panPosition.x,
      y: e.touches[0].clientY - panPosition.y,
    });
  };

  const handleTouchMove = (e) => {
    if (!isDragging || zoomLevel <= 1 || !e.touches[0]) return;
    setPanPosition({
      x: e.touches[0].clientX - dragStart.x,
      y: e.touches[0].clientY - dragStart.y,
    });
  };

  const handleTouchEnd = (e) => {
    if (isDragging) {
      setIsDragging(false);
      return;
    }
    // Horizontal swipe to flip camera angles on mobile when not zoomed
    if (zoomLevel <= 1 && e.changedTouches && e.changedTouches[0]) {
      const deltaX = e.changedTouches[0].clientX - touchStartRef.current.x;
      const deltaY = e.changedTouches[0].clientY - touchStartRef.current.y;
      if (Math.abs(deltaX) > 45 && Math.abs(deltaX) > Math.abs(deltaY) * 1.5) {
        if (deltaX > 0) {
          handlePrevAngle();
        } else {
          handleNextAngle();
        }
      }
    }
  };

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
      if (e.key === "ArrowLeft") {
        setActiveImageIndex((prev) => {
          const newIdx = prev > 0 ? prev - 1 : images.length - 1;
          if (newIdx !== prev) setIsAngleLoading(true);
          return newIdx;
        });
        setZoomLevel(1);
        setPanPosition({ x: 0, y: 0 });
      } else if (e.key === "ArrowRight") {
        setActiveImageIndex((prev) => {
          const newIdx = prev < images.length - 1 ? prev + 1 : 0;
          if (newIdx !== prev) setIsAngleLoading(true);
          return newIdx;
        });
        setZoomLevel(1);
        setPanPosition({ x: 0, y: 0 });
      } else if (e.key === "Escape") {
        setIsFullscreen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [images.length]);

  const openFullscreen = () => setIsFullscreen(true);

  const closeFullscreen = () => {
    setIsFullscreen(false);
    setZoomLevel(1);
    setPanPosition({ x: 0, y: 0 });
  };

  // Shader filter style
  const shaderFilterStyle = useMemo(() => {
    if (shaderMode === "clay") {
      return { filter: "grayscale(100%) contrast(115%) brightness(110%)" };
    }
    if (shaderMode === "wireframe") {
      return { filter: "invert(90%) hue-rotate(180deg) contrast(170%)" };
    }
    return { filter: "none" };
  }, [shaderMode]);

  const activeImage = images[activeImageIndex] || images[0];

  // Spread onto the canvas: drag to pan when zoomed, swipe to flip angles
  const panHandlers = {
    onMouseDown: handleMouseDown,
    onMouseMove: handleMouseMove,
    onMouseUp: handleMouseUp,
    onMouseLeave: handleMouseUp,
    onTouchStart: handleTouchStart,
    onTouchMove: handleTouchMove,
    onTouchEnd: handleTouchEnd,
  };

  const imageTransform = {
    transform: `scale(${zoomLevel}) translate(${panPosition.x / zoomLevel}px, ${panPosition.y / zoomLevel}px)`,
    transition: isDragging ? "none" : "transform 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
  };

  return {
    activeImageIndex,
    activeImage,
    isAngleLoading,
    setIsAngleLoading,
    zoomLevel,
    isDragging,
    isFullscreen,
    shaderMode,
    setShaderMode,
    shaderFilterStyle,
    switchAngle,
    handlePrevAngle,
    handleNextAngle,
    handleZoomChange,
    handleResetZoom,
    panHandlers,
    imageTransform,
    openFullscreen,
    closeFullscreen,
  };
}

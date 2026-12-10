import type { ExportResult } from '@shared/ipc'

function nextPaint(): Promise<void> {
  return new Promise<void>((resolve) => {
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
    } else {
      setTimeout(resolve, 0)
    }
  })
}

/** Chụp đúng vùng tử DOM sau khi React đã vẽ xong trạng thái xuất ảnh. */
export async function captureElementImage(element: HTMLElement): Promise<ExportResult> {
  await nextPaint()
  const rect = element.getBoundingClientRect()
  return window.api.exportImage({
    x: rect.x,
    y: rect.y,
    width: rect.width,
    height: rect.height,
    scrollX: window.scrollX,
    scrollY: window.scrollY
  })
}

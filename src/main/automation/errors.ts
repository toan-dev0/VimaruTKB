export type AutomationErrorCode =
  'network' | 'timeout' | 'circuit' | 'structure' | 'session' | 'not-open' | 'unknown'

export class AutomationError extends Error {
  readonly code: AutomationErrorCode
  override readonly cause?: unknown

  constructor(code: AutomationErrorCode, message: string, cause?: unknown) {
    super(message)
    this.name = 'AutomationError'
    this.code = code
    this.cause = cause
  }
}

const FRIENDLY: Record<AutomationErrorCode, string> = {
  network: 'Không kết nối được tới dktt.vimaru.edu.vn. Vui lòng kiểm tra kết nối mạng và thử lại.',
  timeout: 'Trang Vimaru phản hồi chậm. Vui lòng thử lại.',
  circuit:
    'Phiên làm việc với Vimaru bị ngắt. Ứng dụng đã thử tải lại nhưng chưa thành công. Vui lòng thử lại sau.',
  structure: 'Cấu trúc trang Vimaru đã thay đổi. Không đọc được dữ liệu mong đợi.',
  session: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
  'not-open': 'Chưa tới đợt đăng ký hoặc chưa đọc được lịch học phần.',
  unknown: 'Đã xảy ra lỗi khi đọc dữ liệu Vimaru.'
}

export function toAutomationError(
  error: unknown,
  fallback: AutomationErrorCode = 'unknown'
): AutomationError {
  if (error instanceof AutomationError) return error
  const message = error instanceof Error ? error.message : String(error)
  if (/timeout|timed out/i.test(message))
    return new AutomationError('timeout', FRIENDLY.timeout, error)
  if (/net::|ERR_|network|ENOTFOUND|ECONN/i.test(message)) {
    return new AutomationError('network', FRIENDLY.network, error)
  }
  return new AutomationError(fallback, FRIENDLY[fallback], error)
}

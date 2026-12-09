import { test, expect, _electron as electron } from '@playwright/test'
import { resolve } from 'node:path'

test('E2E read-only: login giả → scrape fixture → solve → export', async () => {
  const env: Record<string, string> = {}
  for (const [key, value] of Object.entries(process.env)) {
    if (value !== undefined) env[key] = value
  }
  env['VIMARU_TKB_E2E'] = '1'
  env['VIMARU_TKB_FIXTURE_DIR'] = resolve('tests/fixtures')
  delete env['ELECTRON_RUN_AS_NODE']

  const app = await electron.launch({ args: ['.', '--no-sandbox'], env })
  const page = await app.firstWindow()

  const externalRequests: string[] = []
  await page.route('**', (route) => {
    const url = route.request().url()
    if (/^https?:/i.test(url)) {
      externalRequests.push(url)
      return route.abort()
    }
    return route.continue()
  })
  page.on('request', (request) => {
    const url = request.url()
    if (/^https?:/i.test(url)) externalRequests.push(url)
  })

  await expect(page.getByRole('heading', { name: 'VIMARU TKB' })).toBeVisible()

  // Thanh ủng hộ luôn hiện, mở hộp thoại QR
  await page.getByRole('button', { name: 'Ủng hộ VIMARU TKB' }).click()
  await expect(page.getByRole('dialog', { name: 'Ủng hộ VIMARU TKB' })).toBeVisible()
  const qrImage = page.getByAltText('Mã QR ủng hộ VIMARU TKB')
  await expect(qrImage).toBeVisible()
  expect(
    await qrImage.evaluate((img) => (img as unknown as { naturalWidth?: number }).naturalWidth ?? 0)
  ).toBeGreaterThan(0)
  await page.getByRole('button', { name: 'Đóng', exact: true }).click()

  // Môn học của tôi (scrape fixture)
  await page.getByRole('button', { name: 'Môn học của tôi' }).click()
  await expect(page.getByText('Môn mẫu A', { exact: true })).toBeVisible()
  await expect(page.getByText('Đã đạt', { exact: true }).first()).toBeVisible()

  // Chọn môn: mặc định tick môn bắt buộc
  await page.getByRole('button', { name: 'Chọn môn đăng ký' }).click()
  await expect(page.getByRole('checkbox', { name: 'Chọn môn Môn mẫu A' })).toBeChecked()

  // Tạo thời khóa biểu
  await page.getByRole('button', { name: 'Xếp thời khóa biểu' }).click()
  await page.getByText('Chọn giảng viên (không bắt buộc)').click()
  await page.getByRole('button', { name: /Nguyễn Vương Thịnh/ }).click()
  await page.getByRole('button', { name: 'Tạo thời khóa biểu' }).click()
  const resultTable = page.locator('table.result-table')
  await expect(resultTable).toContainText('N04.TH1')
  await expect(resultTable).toContainText('312-A4')
  await expect(resultTable).toContainText('317-A4')
  await expect(resultTable).toContainText('Nguyễn Vương Thịnh')

  // Xuất phiếu
  await page.getByRole('button', { name: 'Xuất phiếu Excel (CSV)' }).click()
  await expect(page.getByRole('status')).toContainText('vimaru-e2e-phieu.csv')

  // Tạo phương án khác: hết nghiệm báo rõ, giữ phương án
  await page.getByRole('button', { name: 'Tạo phương án khác' }).click()
  await expect(page.getByRole('alert')).toContainText('Đã hết phương án')

  // Đủ 3 lần tạo TKB thành công -> hiện thông báo ủng hộ
  for (let index = 0; index < 2; index += 1) {
    await page.getByRole('button', { name: 'Tạo thời khóa biểu' }).click()
    await page.waitForTimeout(400)
  }
  await expect(page.getByText('Ủng hộ VIMARU TKB?')).toBeVisible()

  // Read-only: không có nút ghi lên tài khoản
  await expect(page.getByRole('button', { name: 'Đăng ký', exact: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Đổi lịch', exact: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Hủy đăng ký', exact: true })).toHaveCount(0)

  // Cài đặt: đăng nhập bằng tài khoản khác quay về màn hình đăng nhập
  await page.getByRole('button', { name: 'Cài đặt' }).click()
  await page.getByRole('button', { name: 'Đăng nhập bằng tài khoản khác' }).click()
  await expect(page.getByRole('button', { name: 'Đăng nhập Vimaru' })).toBeVisible()

  // Không gọi mạng thật
  expect(externalRequests).toEqual([])

  await app.close()
})

test('E2E học chung: hai tài khoản nhận lịch và tối ưu môn chung', async () => {
  const env: Record<string, string> = {}
  for (const [key, value] of Object.entries(process.env)) {
    if (value !== undefined) env[key] = value
  }
  env['VIMARU_TKB_E2E'] = '1'
  env['VIMARU_TKB_FIXTURE_DIR'] = resolve('tests/fixtures')
  delete env['ELECTRON_RUN_AS_NODE']

  const app = await electron.launch({ args: ['.', '--no-sandbox'], env })
  const page = await app.firstWindow()
  const externalRequests: string[] = []
  page.on('request', (request) => {
    if (/^https?:/i.test(request.url())) externalRequests.push(request.url())
  })
  await page.route('**', (route) => {
    if (/^https?:/i.test(route.request().url())) return route.abort()
    return route.continue()
  })

  await expect(page.getByRole('heading', { name: 'VIMARU TKB' })).toBeVisible()
  await page.getByRole('button', { name: 'Xếp lịch nhóm' }).click()
  await expect(page.getByText('Sinh viên A', { exact: true })).toBeVisible()
  await expect(page.getByText('Sinh viên B', { exact: true })).toBeVisible()

  await page.getByRole('button', { name: 'Xếp lịch cho nhóm' }).click()
  await expect(page.getByText('Kết quả xếp lịch nhóm')).toBeVisible({ timeout: 30000 })
  const shared = page.locator('.shared-list')
  await expect(shared).toContainText('Môn mẫu A')
  await expect(shared).toContainText('Sinh viên A, Sinh viên B')
  expect(externalRequests).toEqual([])

  await app.close()
})

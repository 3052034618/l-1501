import { ipcMain } from 'electron'
import * as userService from './services/userService'
import * as parcelService from './services/parcelService'
import * as lockerService from './services/lockerService'
import * as returnService from './services/returnService'
import * as financeService from './services/financeService'
import * as workOrderService from './services/workOrderService'
import * as statsService from './services/statsService'
import * as smsService from './services/smsService'

let currentUser: any = null

export function registerIpcHandlers() {
  ipcMain.handle('user:login', async (_, username, password) => {
    const user = userService.login(username, password)
    if (user) {
      currentUser = user
      return { success: true, user }
    }
    return { success: false, message: '用户名或密码错误' }
  })

  ipcMain.handle('user:getCurrent', () => {
    return currentUser
  })

  ipcMain.handle('user:logout', () => {
    currentUser = null
    return { success: true }
  })

  ipcMain.handle('user:list', (_, params) => {
    return userService.getUserList(params)
  })

  ipcMain.handle('user:create', (_, user) => {
    return userService.createUser(user)
  })

  ipcMain.handle('user:update', (_, user) => {
    return userService.updateUser(user)
  })

  ipcMain.handle('user:delete', (_, id) => {
    return userService.deleteUser(id)
  })

  ipcMain.handle('parcel:scanInbound', (_, waybillNo, parcelInfo) => {
    return parcelService.scanInbound(waybillNo, parcelInfo)
  })

  ipcMain.handle('parcel:list', (_, params) => {
    return parcelService.getParcelList(params)
  })

  ipcMain.handle('parcel:detail', (_, id) => {
    return parcelService.getParcelDetail(id)
  })

  ipcMain.handle('parcel:pickup', (_, pickupCode) => {
    return parcelService.pickupParcel(pickupCode)
  })

  ipcMain.handle('parcel:overdue', () => {
    return parcelService.getOverdueParcels()
  })

  ipcMain.handle('parcel:updateStatus', (_, id, status) => {
    return parcelService.updateParcelStatus(id, status)
  })

  ipcMain.handle('locker:list', (_, params) => {
    return lockerService.getLockerList(params)
  })

  ipcMain.handle('locker:status', () => {
    return lockerService.getLockerStatus()
  })

  ipcMain.handle('locker:update', (_, locker) => {
    return lockerService.updateLocker(locker)
  })

  ipcMain.handle('return:create', (_, order) => {
    return returnService.createReturnOrder(order)
  })

  ipcMain.handle('return:list', (_, params) => {
    return returnService.getReturnList(params)
  })

  ipcMain.handle('return:assign', (_, id, courierId, timeWindow) => {
    return returnService.assignCourier(id, courierId, timeWindow)
  })

  ipcMain.handle('return:updateStatus', (_, id, status) => {
    return returnService.updateReturnStatus(id, status)
  })

  ipcMain.handle('finance:summary', (_, params) => {
    return financeService.getFinancialSummary(params)
  })

  ipcMain.handle('finance:settlementList', (_, params) => {
    return financeService.getSettlementList(params)
  })

  ipcMain.handle('finance:createSettlement', (_, expressCompany, month) => {
    return financeService.createSettlement(expressCompany, month)
  })

  ipcMain.handle('workorder:list', (_, params) => {
    return workOrderService.getWorkOrderList(params)
  })

  ipcMain.handle('workorder:create', (_, order) => {
    return workOrderService.createWorkOrder(order)
  })

  ipcMain.handle('workorder:handle', (_, id, handler, result) => {
    return workOrderService.handleWorkOrder(id, handler, result)
  })

  ipcMain.handle('stats:daily', (_, date) => {
    return statsService.getDailyStats(date)
  })

  ipcMain.handle('stats:monthly', (_, month) => {
    return statsService.getMonthlyStats(month)
  })

  ipcMain.handle('stats:exportMonthly', (_, month) => {
    return statsService.exportMonthlyReport(month)
  })

  ipcMain.handle('sms:send', (_, phone, content) => {
    return smsService.sendSms(phone, content)
  })

  ipcMain.handle('courier:list', () => {
    return userService.getCourierList()
  })
}

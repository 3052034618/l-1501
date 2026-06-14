import { contextBridge, ipcRenderer } from 'electron'

const api = {
  login: (username: string, password: string) => 
    ipcRenderer.invoke('user:login', username, password),
  
  getCurrentUser: () => ipcRenderer.invoke('user:getCurrent'),
  logout: () => ipcRenderer.invoke('user:logout'),
  getUserList: (params: any) => ipcRenderer.invoke('user:list', params),
  createUser: (user: any) => ipcRenderer.invoke('user:create', user),
  updateUser: (user: any) => ipcRenderer.invoke('user:update', user),
  deleteUser: (id: number) => ipcRenderer.invoke('user:delete', id),

  scanInbound: (waybillNo: string, parcelInfo: any) =>
    ipcRenderer.invoke('parcel:scanInbound', waybillNo, parcelInfo),
  getParcelList: (params: any) => ipcRenderer.invoke('parcel:list', params),
  getParcelDetail: (id: number) => ipcRenderer.invoke('parcel:detail', id),
  pickupParcel: (pickupCode: string) => ipcRenderer.invoke('parcel:pickup', pickupCode),
  getOverdueParcels: () => ipcRenderer.invoke('parcel:overdue'),
  updateParcelStatus: (id: number, status: string) =>
    ipcRenderer.invoke('parcel:updateStatus', id, status),

  getLockerList: (params: any) => ipcRenderer.invoke('locker:list', params),
  getLockerStatus: () => ipcRenderer.invoke('locker:status'),
  updateLocker: (locker: any) => ipcRenderer.invoke('locker:update', locker),

  createReturnOrder: (order: any) => ipcRenderer.invoke('return:create', order),
  getReturnList: (params: any) => ipcRenderer.invoke('return:list', params),
  assignReturnCourier: (id: number, courierId: number, timeWindow: string) =>
    ipcRenderer.invoke('return:assign', id, courierId, timeWindow),
  updateReturnStatus: (id: number, status: string) =>
    ipcRenderer.invoke('return:updateStatus', id, status),

  getFinancialSummary: (params: any) => ipcRenderer.invoke('finance:summary', params),
  getSettlementList: (params: any) => ipcRenderer.invoke('finance:settlementList', params),
  createSettlement: (expressCompany: string, month: string) =>
    ipcRenderer.invoke('finance:createSettlement', expressCompany, month),

  getWorkOrderList: (params: any) => ipcRenderer.invoke('workorder:list', params),
  createWorkOrder: (order: any) => ipcRenderer.invoke('workorder:create', order),
  handleWorkOrder: (id: number, handler: string, result: string) =>
    ipcRenderer.invoke('workorder:handle', id, handler, result),

  getDailyStats: (date: string) => ipcRenderer.invoke('stats:daily', date),
  getMonthlyStats: (month: string) => ipcRenderer.invoke('stats:monthly', month),
  exportMonthlyReport: (month: string) =>
    ipcRenderer.invoke('stats:exportMonthly', month),

  sendSms: (phone: string, content: string) =>
    ipcRenderer.invoke('sms:send', phone, content),

  getCourierList: () => ipcRenderer.invoke('courier:list')
}

contextBridge.exposeInMainWorld('api', api)

export type ApiType = typeof api

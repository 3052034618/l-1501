declare global {
  interface Window {
    api: {
      login: (username: string, password: string) => Promise<any>
      getCurrentUser: () => Promise<any>
      logout: () => Promise<any>
      getUserList: (params: any) => Promise<any>
      createUser: (user: any) => Promise<any>
      updateUser: (user: any) => Promise<any>
      deleteUser: (id: number) => Promise<any>

      scanInbound: (waybillNo: string, parcelInfo: any) => Promise<any>
      getParcelList: (params: any) => Promise<any>
      getParcelDetail: (id: number) => Promise<any>
      pickupParcel: (pickupCode: string) => Promise<any>
      getOverdueParcels: () => Promise<any>
      updateParcelStatus: (id: number, status: string) => Promise<any>

      getLockerList: (params: any) => Promise<any>
      getLockerStatus: () => Promise<any>
      updateLocker: (locker: any) => Promise<any>

      createReturnOrder: (order: any) => Promise<any>
      getReturnList: (params: any) => Promise<any>
      assignReturnCourier: (id: number, courierId: number, timeWindow: string) => Promise<any>
      updateReturnStatus: (id: number, status: string) => Promise<any>

      getFinancialSummary: (params: any) => Promise<any>
      getSettlementList: (params: any) => Promise<any>
      createSettlement: (expressCompany: string, month: string) => Promise<any>

      getWorkOrderList: (params: any) => Promise<any>
      createWorkOrder: (order: any) => Promise<any>
      handleWorkOrder: (id: number, handler: string, result: string) => Promise<any>

      getDailyStats: (date: string) => Promise<any>
      getMonthlyStats: (month: string) => Promise<any>
      exportMonthlyReport: (month: string) => Promise<any>

      sendSms: (phone: string, content: string) => Promise<any>

      getCourierList: () => Promise<any>
    }
  }
}

export {}

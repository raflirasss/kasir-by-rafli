import PosController from './PosController'
import OfflineSyncController from './OfflineSyncController'
import HeldCartController from './HeldCartController'
import ShiftController from './ShiftController'
import OrderController from './OrderController'
import OpenOrderController from './OpenOrderController'
const Controllers = {
    PosController: Object.assign(PosController, PosController),
OfflineSyncController: Object.assign(OfflineSyncController, OfflineSyncController),
HeldCartController: Object.assign(HeldCartController, HeldCartController),
ShiftController: Object.assign(ShiftController, ShiftController),
OrderController: Object.assign(OrderController, OrderController),
OpenOrderController: Object.assign(OpenOrderController, OpenOrderController),
}

export default Controllers
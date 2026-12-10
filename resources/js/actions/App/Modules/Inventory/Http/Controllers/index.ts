import InventoryController from './InventoryController'
import StockMovementController from './StockMovementController'
import StockOpnameController from './StockOpnameController'
import RecipeController from './RecipeController'
import SupplierController from './SupplierController'
import PurchaseOrderController from './PurchaseOrderController'
import StockTransferController from './StockTransferController'
const Controllers = {
    InventoryController: Object.assign(InventoryController, InventoryController),
StockMovementController: Object.assign(StockMovementController, StockMovementController),
StockOpnameController: Object.assign(StockOpnameController, StockOpnameController),
RecipeController: Object.assign(RecipeController, RecipeController),
SupplierController: Object.assign(SupplierController, SupplierController),
PurchaseOrderController: Object.assign(PurchaseOrderController, PurchaseOrderController),
StockTransferController: Object.assign(StockTransferController, StockTransferController),
}

export default Controllers
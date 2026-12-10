import ProductController from './ProductController'
import CatalogSettingsController from './CatalogSettingsController'
import ModifierGroupController from './ModifierGroupController'
import DiscountController from './DiscountController'
const Controllers = {
    ProductController: Object.assign(ProductController, ProductController),
CatalogSettingsController: Object.assign(CatalogSettingsController, CatalogSettingsController),
ModifierGroupController: Object.assign(ModifierGroupController, ModifierGroupController),
DiscountController: Object.assign(DiscountController, DiscountController),
}

export default Controllers
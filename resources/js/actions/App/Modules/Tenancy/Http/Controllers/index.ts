import SwitchTenantController from './SwitchTenantController'
import BusinessSettingsController from './BusinessSettingsController'
const Controllers = {
    SwitchTenantController: Object.assign(SwitchTenantController, SwitchTenantController),
BusinessSettingsController: Object.assign(BusinessSettingsController, BusinessSettingsController),
}

export default Controllers
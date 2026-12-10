import PosCustomerController from './PosCustomerController'
import CustomerController from './CustomerController'
const Controllers = {
    PosCustomerController: Object.assign(PosCustomerController, PosCustomerController),
CustomerController: Object.assign(CustomerController, CustomerController),
}

export default Controllers
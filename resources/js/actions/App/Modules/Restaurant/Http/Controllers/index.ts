import RestaurantController from './RestaurantController'
import QueueDisplayController from './QueueDisplayController'
import KitchenController from './KitchenController'
import GuestOrderController from './GuestOrderController'
const Controllers = {
    RestaurantController: Object.assign(RestaurantController, RestaurantController),
QueueDisplayController: Object.assign(QueueDisplayController, QueueDisplayController),
KitchenController: Object.assign(KitchenController, KitchenController),
GuestOrderController: Object.assign(GuestOrderController, GuestOrderController),
}

export default Controllers
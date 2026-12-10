import Tenancy from './Tenancy'
import Access from './Access'
import Branches from './Branches'
import Team from './Team'
import Onboarding from './Onboarding'
import Audit from './Audit'
import Catalog from './Catalog'
import Sales from './Sales'
import Inventory from './Inventory'
import Restaurant from './Restaurant'
import Customers from './Customers'
import Reports from './Reports'
const Modules = {
    Tenancy: Object.assign(Tenancy, Tenancy),
Access: Object.assign(Access, Access),
Branches: Object.assign(Branches, Branches),
Team: Object.assign(Team, Team),
Onboarding: Object.assign(Onboarding, Onboarding),
Audit: Object.assign(Audit, Audit),
Catalog: Object.assign(Catalog, Catalog),
Sales: Object.assign(Sales, Sales),
Inventory: Object.assign(Inventory, Inventory),
Restaurant: Object.assign(Restaurant, Restaurant),
Customers: Object.assign(Customers, Customers),
Reports: Object.assign(Reports, Reports),
}

export default Modules
import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition } from './../../../wayfinder'
/**
* @see \App\Modules\Inventory\Http\Controllers\StockOpnameController::create
 * @see app/Modules/Inventory/Http/Controllers/StockOpnameController.php:25
 * @route '/inventory/opname'
 */
export const create = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: create.url(options),
    method: 'get',
})

create.definition = {
    methods: ["get","head"],
    url: '/inventory/opname',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Modules\Inventory\Http\Controllers\StockOpnameController::create
 * @see app/Modules/Inventory/Http/Controllers/StockOpnameController.php:25
 * @route '/inventory/opname'
 */
create.url = (options?: RouteQueryOptions) => {
    return create.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Inventory\Http\Controllers\StockOpnameController::create
 * @see app/Modules/Inventory/Http/Controllers/StockOpnameController.php:25
 * @route '/inventory/opname'
 */
create.get = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: create.url(options),
    method: 'get',
})
/**
* @see \App\Modules\Inventory\Http\Controllers\StockOpnameController::create
 * @see app/Modules/Inventory/Http/Controllers/StockOpnameController.php:25
 * @route '/inventory/opname'
 */
create.head = (options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: create.url(options),
    method: 'head',
})

    /**
* @see \App\Modules\Inventory\Http\Controllers\StockOpnameController::create
 * @see app/Modules/Inventory/Http/Controllers/StockOpnameController.php:25
 * @route '/inventory/opname'
 */
    const createForm = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: create.url(options),
        method: 'get',
    })

            /**
* @see \App\Modules\Inventory\Http\Controllers\StockOpnameController::create
 * @see app/Modules/Inventory/Http/Controllers/StockOpnameController.php:25
 * @route '/inventory/opname'
 */
        createForm.get = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: create.url(options),
            method: 'get',
        })
            /**
* @see \App\Modules\Inventory\Http\Controllers\StockOpnameController::create
 * @see app/Modules/Inventory/Http/Controllers/StockOpnameController.php:25
 * @route '/inventory/opname'
 */
        createForm.head = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: create.url({
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'HEAD',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'get',
        })
    
    create.form = createForm
/**
* @see \App\Modules\Inventory\Http\Controllers\StockOpnameController::store
 * @see app/Modules/Inventory/Http/Controllers/StockOpnameController.php:57
 * @route '/inventory/opname'
 */
export const store = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(options),
    method: 'post',
})

store.definition = {
    methods: ["post"],
    url: '/inventory/opname',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Modules\Inventory\Http\Controllers\StockOpnameController::store
 * @see app/Modules/Inventory/Http/Controllers/StockOpnameController.php:57
 * @route '/inventory/opname'
 */
store.url = (options?: RouteQueryOptions) => {
    return store.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Inventory\Http\Controllers\StockOpnameController::store
 * @see app/Modules/Inventory/Http/Controllers/StockOpnameController.php:57
 * @route '/inventory/opname'
 */
store.post = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(options),
    method: 'post',
})

    /**
* @see \App\Modules\Inventory\Http\Controllers\StockOpnameController::store
 * @see app/Modules/Inventory/Http/Controllers/StockOpnameController.php:57
 * @route '/inventory/opname'
 */
    const storeForm = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: store.url(options),
        method: 'post',
    })

            /**
* @see \App\Modules\Inventory\Http\Controllers\StockOpnameController::store
 * @see app/Modules/Inventory/Http/Controllers/StockOpnameController.php:57
 * @route '/inventory/opname'
 */
        storeForm.post = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: store.url(options),
            method: 'post',
        })
    
    store.form = storeForm
const opname = {
    create: Object.assign(create, create),
store: Object.assign(store, store),
}

export default opname
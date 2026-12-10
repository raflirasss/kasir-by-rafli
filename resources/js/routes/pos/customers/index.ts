import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition } from './../../../wayfinder'
/**
* @see \App\Modules\Customers\Http\Controllers\PosCustomerController::search
 * @see app/Modules/Customers/Http/Controllers/PosCustomerController.php:27
 * @route '/pos/customers'
 */
export const search = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: search.url(options),
    method: 'get',
})

search.definition = {
    methods: ["get","head"],
    url: '/pos/customers',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Modules\Customers\Http\Controllers\PosCustomerController::search
 * @see app/Modules/Customers/Http/Controllers/PosCustomerController.php:27
 * @route '/pos/customers'
 */
search.url = (options?: RouteQueryOptions) => {
    return search.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Customers\Http\Controllers\PosCustomerController::search
 * @see app/Modules/Customers/Http/Controllers/PosCustomerController.php:27
 * @route '/pos/customers'
 */
search.get = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: search.url(options),
    method: 'get',
})
/**
* @see \App\Modules\Customers\Http\Controllers\PosCustomerController::search
 * @see app/Modules/Customers/Http/Controllers/PosCustomerController.php:27
 * @route '/pos/customers'
 */
search.head = (options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: search.url(options),
    method: 'head',
})

    /**
* @see \App\Modules\Customers\Http\Controllers\PosCustomerController::search
 * @see app/Modules/Customers/Http/Controllers/PosCustomerController.php:27
 * @route '/pos/customers'
 */
    const searchForm = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: search.url(options),
        method: 'get',
    })

            /**
* @see \App\Modules\Customers\Http\Controllers\PosCustomerController::search
 * @see app/Modules/Customers/Http/Controllers/PosCustomerController.php:27
 * @route '/pos/customers'
 */
        searchForm.get = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: search.url(options),
            method: 'get',
        })
            /**
* @see \App\Modules\Customers\Http\Controllers\PosCustomerController::search
 * @see app/Modules/Customers/Http/Controllers/PosCustomerController.php:27
 * @route '/pos/customers'
 */
        searchForm.head = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: search.url({
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'HEAD',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'get',
        })
    
    search.form = searchForm
/**
* @see \App\Modules\Customers\Http\Controllers\PosCustomerController::store
 * @see app/Modules/Customers/Http/Controllers/PosCustomerController.php:51
 * @route '/pos/customers'
 */
export const store = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(options),
    method: 'post',
})

store.definition = {
    methods: ["post"],
    url: '/pos/customers',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Modules\Customers\Http\Controllers\PosCustomerController::store
 * @see app/Modules/Customers/Http/Controllers/PosCustomerController.php:51
 * @route '/pos/customers'
 */
store.url = (options?: RouteQueryOptions) => {
    return store.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Customers\Http\Controllers\PosCustomerController::store
 * @see app/Modules/Customers/Http/Controllers/PosCustomerController.php:51
 * @route '/pos/customers'
 */
store.post = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(options),
    method: 'post',
})

    /**
* @see \App\Modules\Customers\Http\Controllers\PosCustomerController::store
 * @see app/Modules/Customers/Http/Controllers/PosCustomerController.php:51
 * @route '/pos/customers'
 */
    const storeForm = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: store.url(options),
        method: 'post',
    })

            /**
* @see \App\Modules\Customers\Http\Controllers\PosCustomerController::store
 * @see app/Modules/Customers/Http/Controllers/PosCustomerController.php:51
 * @route '/pos/customers'
 */
        storeForm.post = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: store.url(options),
            method: 'post',
        })
    
    store.form = storeForm
const customers = {
    search: Object.assign(search, search),
store: Object.assign(store, store),
}

export default customers
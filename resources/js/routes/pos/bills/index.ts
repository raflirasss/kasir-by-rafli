import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition } from './../../../wayfinder'
/**
* @see \App\Modules\Sales\Http\Controllers\OpenOrderController::store
 * @see app/Modules/Sales/Http/Controllers/OpenOrderController.php:80
 * @route '/pos/bills'
 */
export const store = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(options),
    method: 'post',
})

store.definition = {
    methods: ["post"],
    url: '/pos/bills',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Modules\Sales\Http\Controllers\OpenOrderController::store
 * @see app/Modules/Sales/Http/Controllers/OpenOrderController.php:80
 * @route '/pos/bills'
 */
store.url = (options?: RouteQueryOptions) => {
    return store.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Sales\Http\Controllers\OpenOrderController::store
 * @see app/Modules/Sales/Http/Controllers/OpenOrderController.php:80
 * @route '/pos/bills'
 */
store.post = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(options),
    method: 'post',
})

    /**
* @see \App\Modules\Sales\Http\Controllers\OpenOrderController::store
 * @see app/Modules/Sales/Http/Controllers/OpenOrderController.php:80
 * @route '/pos/bills'
 */
    const storeForm = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: store.url(options),
        method: 'post',
    })

            /**
* @see \App\Modules\Sales\Http\Controllers\OpenOrderController::store
 * @see app/Modules/Sales/Http/Controllers/OpenOrderController.php:80
 * @route '/pos/bills'
 */
        storeForm.post = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: store.url(options),
            method: 'post',
        })
    
    store.form = storeForm
const bills = {
    store: Object.assign(store, store),
}

export default bills
import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition } from './../../wayfinder'
import held from './held'
import bills from './bills'
import customers from './customers'
/**
* @see \App\Modules\Sales\Http\Controllers\PosController::checkout
 * @see app/Modules/Sales/Http/Controllers/PosController.php:78
 * @route '/pos/checkout'
 */
export const checkout = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: checkout.url(options),
    method: 'post',
})

checkout.definition = {
    methods: ["post"],
    url: '/pos/checkout',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Modules\Sales\Http\Controllers\PosController::checkout
 * @see app/Modules/Sales/Http/Controllers/PosController.php:78
 * @route '/pos/checkout'
 */
checkout.url = (options?: RouteQueryOptions) => {
    return checkout.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Sales\Http\Controllers\PosController::checkout
 * @see app/Modules/Sales/Http/Controllers/PosController.php:78
 * @route '/pos/checkout'
 */
checkout.post = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: checkout.url(options),
    method: 'post',
})

    /**
* @see \App\Modules\Sales\Http\Controllers\PosController::checkout
 * @see app/Modules/Sales/Http/Controllers/PosController.php:78
 * @route '/pos/checkout'
 */
    const checkoutForm = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: checkout.url(options),
        method: 'post',
    })

            /**
* @see \App\Modules\Sales\Http\Controllers\PosController::checkout
 * @see app/Modules/Sales/Http/Controllers/PosController.php:78
 * @route '/pos/checkout'
 */
        checkoutForm.post = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: checkout.url(options),
            method: 'post',
        })
    
    checkout.form = checkoutForm
/**
* @see \App\Modules\Sales\Http\Controllers\OfflineSyncController::sync
 * @see app/Modules/Sales/Http/Controllers/OfflineSyncController.php:26
 * @route '/pos/sync'
 */
export const sync = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: sync.url(options),
    method: 'post',
})

sync.definition = {
    methods: ["post"],
    url: '/pos/sync',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Modules\Sales\Http\Controllers\OfflineSyncController::sync
 * @see app/Modules/Sales/Http/Controllers/OfflineSyncController.php:26
 * @route '/pos/sync'
 */
sync.url = (options?: RouteQueryOptions) => {
    return sync.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Sales\Http\Controllers\OfflineSyncController::sync
 * @see app/Modules/Sales/Http/Controllers/OfflineSyncController.php:26
 * @route '/pos/sync'
 */
sync.post = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: sync.url(options),
    method: 'post',
})

    /**
* @see \App\Modules\Sales\Http\Controllers\OfflineSyncController::sync
 * @see app/Modules/Sales/Http/Controllers/OfflineSyncController.php:26
 * @route '/pos/sync'
 */
    const syncForm = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: sync.url(options),
        method: 'post',
    })

            /**
* @see \App\Modules\Sales\Http\Controllers\OfflineSyncController::sync
 * @see app/Modules/Sales/Http/Controllers/OfflineSyncController.php:26
 * @route '/pos/sync'
 */
        syncForm.post = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: sync.url(options),
            method: 'post',
        })
    
    sync.form = syncForm
const pos = {
    checkout: Object.assign(checkout, checkout),
sync: Object.assign(sync, sync),
held: Object.assign(held, held),
bills: Object.assign(bills, bills),
customers: Object.assign(customers, customers),
}

export default pos
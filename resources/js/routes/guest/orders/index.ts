import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition, applyUrlDefaults } from './../../../wayfinder'
/**
* @see \App\Modules\Restaurant\Http\Controllers\GuestOrderController::store
 * @see app/Modules/Restaurant/Http/Controllers/GuestOrderController.php:63
 * @route '/t/{token}/orders'
 */
export const store = (args: { token: string | number } | [token: string | number ] | string | number, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(args, options),
    method: 'post',
})

store.definition = {
    methods: ["post"],
    url: '/t/{token}/orders',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Modules\Restaurant\Http\Controllers\GuestOrderController::store
 * @see app/Modules/Restaurant/Http/Controllers/GuestOrderController.php:63
 * @route '/t/{token}/orders'
 */
store.url = (args: { token: string | number } | [token: string | number ] | string | number, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { token: args }
    }

    
    if (Array.isArray(args)) {
        args = {
                    token: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        token: args.token,
                }

    return store.definition.url
            .replace('{token}', parsedArgs.token.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Restaurant\Http\Controllers\GuestOrderController::store
 * @see app/Modules/Restaurant/Http/Controllers/GuestOrderController.php:63
 * @route '/t/{token}/orders'
 */
store.post = (args: { token: string | number } | [token: string | number ] | string | number, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(args, options),
    method: 'post',
})

    /**
* @see \App\Modules\Restaurant\Http\Controllers\GuestOrderController::store
 * @see app/Modules/Restaurant/Http/Controllers/GuestOrderController.php:63
 * @route '/t/{token}/orders'
 */
    const storeForm = (args: { token: string | number } | [token: string | number ] | string | number, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: store.url(args, options),
        method: 'post',
    })

            /**
* @see \App\Modules\Restaurant\Http\Controllers\GuestOrderController::store
 * @see app/Modules/Restaurant/Http/Controllers/GuestOrderController.php:63
 * @route '/t/{token}/orders'
 */
        storeForm.post = (args: { token: string | number } | [token: string | number ] | string | number, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: store.url(args, options),
            method: 'post',
        })
    
    store.form = storeForm
const orders = {
    store: Object.assign(store, store),
}

export default orders
import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition, applyUrlDefaults } from './../../wayfinder'
import orders from './orders'
/**
* @see \App\Modules\Restaurant\Http\Controllers\GuestOrderController::menu
 * @see app/Modules/Restaurant/Http/Controllers/GuestOrderController.php:42
 * @route '/t/{token}'
 */
export const menu = (args: { token: string | number } | [token: string | number ] | string | number, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: menu.url(args, options),
    method: 'get',
})

menu.definition = {
    methods: ["get","head"],
    url: '/t/{token}',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Modules\Restaurant\Http\Controllers\GuestOrderController::menu
 * @see app/Modules/Restaurant/Http/Controllers/GuestOrderController.php:42
 * @route '/t/{token}'
 */
menu.url = (args: { token: string | number } | [token: string | number ] | string | number, options?: RouteQueryOptions) => {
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

    return menu.definition.url
            .replace('{token}', parsedArgs.token.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Restaurant\Http\Controllers\GuestOrderController::menu
 * @see app/Modules/Restaurant/Http/Controllers/GuestOrderController.php:42
 * @route '/t/{token}'
 */
menu.get = (args: { token: string | number } | [token: string | number ] | string | number, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: menu.url(args, options),
    method: 'get',
})
/**
* @see \App\Modules\Restaurant\Http\Controllers\GuestOrderController::menu
 * @see app/Modules/Restaurant/Http/Controllers/GuestOrderController.php:42
 * @route '/t/{token}'
 */
menu.head = (args: { token: string | number } | [token: string | number ] | string | number, options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: menu.url(args, options),
    method: 'head',
})

    /**
* @see \App\Modules\Restaurant\Http\Controllers\GuestOrderController::menu
 * @see app/Modules/Restaurant/Http/Controllers/GuestOrderController.php:42
 * @route '/t/{token}'
 */
    const menuForm = (args: { token: string | number } | [token: string | number ] | string | number, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: menu.url(args, options),
        method: 'get',
    })

            /**
* @see \App\Modules\Restaurant\Http\Controllers\GuestOrderController::menu
 * @see app/Modules/Restaurant/Http/Controllers/GuestOrderController.php:42
 * @route '/t/{token}'
 */
        menuForm.get = (args: { token: string | number } | [token: string | number ] | string | number, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: menu.url(args, options),
            method: 'get',
        })
            /**
* @see \App\Modules\Restaurant\Http\Controllers\GuestOrderController::menu
 * @see app/Modules/Restaurant/Http/Controllers/GuestOrderController.php:42
 * @route '/t/{token}'
 */
        menuForm.head = (args: { token: string | number } | [token: string | number ] | string | number, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: menu.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'HEAD',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'get',
        })
    
    menu.form = menuForm
/**
* @see \App\Modules\Restaurant\Http\Controllers\GuestOrderController::order
 * @see app/Modules/Restaurant/Http/Controllers/GuestOrderController.php:126
 * @route '/t/{token}/orders/{ref}'
 */
export const order = (args: { token: string | number, ref: string | number } | [token: string | number, ref: string | number ], options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: order.url(args, options),
    method: 'get',
})

order.definition = {
    methods: ["get","head"],
    url: '/t/{token}/orders/{ref}',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Modules\Restaurant\Http\Controllers\GuestOrderController::order
 * @see app/Modules/Restaurant/Http/Controllers/GuestOrderController.php:126
 * @route '/t/{token}/orders/{ref}'
 */
order.url = (args: { token: string | number, ref: string | number } | [token: string | number, ref: string | number ], options?: RouteQueryOptions) => {
    if (Array.isArray(args)) {
        args = {
                    token: args[0],
                    ref: args[1],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        token: args.token,
                                ref: args.ref,
                }

    return order.definition.url
            .replace('{token}', parsedArgs.token.toString())
            .replace('{ref}', parsedArgs.ref.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Restaurant\Http\Controllers\GuestOrderController::order
 * @see app/Modules/Restaurant/Http/Controllers/GuestOrderController.php:126
 * @route '/t/{token}/orders/{ref}'
 */
order.get = (args: { token: string | number, ref: string | number } | [token: string | number, ref: string | number ], options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: order.url(args, options),
    method: 'get',
})
/**
* @see \App\Modules\Restaurant\Http\Controllers\GuestOrderController::order
 * @see app/Modules/Restaurant/Http/Controllers/GuestOrderController.php:126
 * @route '/t/{token}/orders/{ref}'
 */
order.head = (args: { token: string | number, ref: string | number } | [token: string | number, ref: string | number ], options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: order.url(args, options),
    method: 'head',
})

    /**
* @see \App\Modules\Restaurant\Http\Controllers\GuestOrderController::order
 * @see app/Modules/Restaurant/Http/Controllers/GuestOrderController.php:126
 * @route '/t/{token}/orders/{ref}'
 */
    const orderForm = (args: { token: string | number, ref: string | number } | [token: string | number, ref: string | number ], options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: order.url(args, options),
        method: 'get',
    })

            /**
* @see \App\Modules\Restaurant\Http\Controllers\GuestOrderController::order
 * @see app/Modules/Restaurant/Http/Controllers/GuestOrderController.php:126
 * @route '/t/{token}/orders/{ref}'
 */
        orderForm.get = (args: { token: string | number, ref: string | number } | [token: string | number, ref: string | number ], options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: order.url(args, options),
            method: 'get',
        })
            /**
* @see \App\Modules\Restaurant\Http\Controllers\GuestOrderController::order
 * @see app/Modules/Restaurant/Http/Controllers/GuestOrderController.php:126
 * @route '/t/{token}/orders/{ref}'
 */
        orderForm.head = (args: { token: string | number, ref: string | number } | [token: string | number, ref: string | number ], options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: order.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'HEAD',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'get',
        })
    
    order.form = orderForm
const guest = {
    menu: Object.assign(menu, menu),
orders: Object.assign(orders, orders),
order: Object.assign(order, order),
}

export default guest
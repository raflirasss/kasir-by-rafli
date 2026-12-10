import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition, applyUrlDefaults } from './../../../../../../wayfinder'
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
/**
* @see \App\Modules\Restaurant\Http\Controllers\GuestOrderController::show
 * @see app/Modules/Restaurant/Http/Controllers/GuestOrderController.php:126
 * @route '/t/{token}/orders/{ref}'
 */
export const show = (args: { token: string | number, ref: string | number } | [token: string | number, ref: string | number ], options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: show.url(args, options),
    method: 'get',
})

show.definition = {
    methods: ["get","head"],
    url: '/t/{token}/orders/{ref}',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Modules\Restaurant\Http\Controllers\GuestOrderController::show
 * @see app/Modules/Restaurant/Http/Controllers/GuestOrderController.php:126
 * @route '/t/{token}/orders/{ref}'
 */
show.url = (args: { token: string | number, ref: string | number } | [token: string | number, ref: string | number ], options?: RouteQueryOptions) => {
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

    return show.definition.url
            .replace('{token}', parsedArgs.token.toString())
            .replace('{ref}', parsedArgs.ref.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Restaurant\Http\Controllers\GuestOrderController::show
 * @see app/Modules/Restaurant/Http/Controllers/GuestOrderController.php:126
 * @route '/t/{token}/orders/{ref}'
 */
show.get = (args: { token: string | number, ref: string | number } | [token: string | number, ref: string | number ], options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: show.url(args, options),
    method: 'get',
})
/**
* @see \App\Modules\Restaurant\Http\Controllers\GuestOrderController::show
 * @see app/Modules/Restaurant/Http/Controllers/GuestOrderController.php:126
 * @route '/t/{token}/orders/{ref}'
 */
show.head = (args: { token: string | number, ref: string | number } | [token: string | number, ref: string | number ], options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: show.url(args, options),
    method: 'head',
})

    /**
* @see \App\Modules\Restaurant\Http\Controllers\GuestOrderController::show
 * @see app/Modules/Restaurant/Http/Controllers/GuestOrderController.php:126
 * @route '/t/{token}/orders/{ref}'
 */
    const showForm = (args: { token: string | number, ref: string | number } | [token: string | number, ref: string | number ], options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: show.url(args, options),
        method: 'get',
    })

            /**
* @see \App\Modules\Restaurant\Http\Controllers\GuestOrderController::show
 * @see app/Modules/Restaurant/Http/Controllers/GuestOrderController.php:126
 * @route '/t/{token}/orders/{ref}'
 */
        showForm.get = (args: { token: string | number, ref: string | number } | [token: string | number, ref: string | number ], options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: show.url(args, options),
            method: 'get',
        })
            /**
* @see \App\Modules\Restaurant\Http\Controllers\GuestOrderController::show
 * @see app/Modules/Restaurant/Http/Controllers/GuestOrderController.php:126
 * @route '/t/{token}/orders/{ref}'
 */
        showForm.head = (args: { token: string | number, ref: string | number } | [token: string | number, ref: string | number ], options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: show.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'HEAD',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'get',
        })
    
    show.form = showForm
const GuestOrderController = { menu, store, show }

export default GuestOrderController
import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition, applyUrlDefaults } from './../../../../../../wayfinder'
/**
* @see \App\Modules\Sales\Http\Controllers\OpenOrderController::index
 * @see app/Modules/Sales/Http/Controllers/OpenOrderController.php:35
 * @route '/open-orders'
 */
export const index = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: index.url(options),
    method: 'get',
})

index.definition = {
    methods: ["get","head"],
    url: '/open-orders',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Modules\Sales\Http\Controllers\OpenOrderController::index
 * @see app/Modules/Sales/Http/Controllers/OpenOrderController.php:35
 * @route '/open-orders'
 */
index.url = (options?: RouteQueryOptions) => {
    return index.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Sales\Http\Controllers\OpenOrderController::index
 * @see app/Modules/Sales/Http/Controllers/OpenOrderController.php:35
 * @route '/open-orders'
 */
index.get = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: index.url(options),
    method: 'get',
})
/**
* @see \App\Modules\Sales\Http\Controllers\OpenOrderController::index
 * @see app/Modules/Sales/Http/Controllers/OpenOrderController.php:35
 * @route '/open-orders'
 */
index.head = (options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: index.url(options),
    method: 'head',
})

    /**
* @see \App\Modules\Sales\Http\Controllers\OpenOrderController::index
 * @see app/Modules/Sales/Http/Controllers/OpenOrderController.php:35
 * @route '/open-orders'
 */
    const indexForm = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: index.url(options),
        method: 'get',
    })

            /**
* @see \App\Modules\Sales\Http\Controllers\OpenOrderController::index
 * @see app/Modules/Sales/Http/Controllers/OpenOrderController.php:35
 * @route '/open-orders'
 */
        indexForm.get = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: index.url(options),
            method: 'get',
        })
            /**
* @see \App\Modules\Sales\Http\Controllers\OpenOrderController::index
 * @see app/Modules/Sales/Http/Controllers/OpenOrderController.php:35
 * @route '/open-orders'
 */
        indexForm.head = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: index.url({
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'HEAD',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'get',
        })
    
    index.form = indexForm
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
/**
* @see \App\Modules\Sales\Http\Controllers\OpenOrderController::settle
 * @see app/Modules/Sales/Http/Controllers/OpenOrderController.php:108
 * @route '/open-orders/{order}/settle'
 */
export const settle = (args: { order: string | { id: string } } | [order: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: settle.url(args, options),
    method: 'post',
})

settle.definition = {
    methods: ["post"],
    url: '/open-orders/{order}/settle',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Modules\Sales\Http\Controllers\OpenOrderController::settle
 * @see app/Modules/Sales/Http/Controllers/OpenOrderController.php:108
 * @route '/open-orders/{order}/settle'
 */
settle.url = (args: { order: string | { id: string } } | [order: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { order: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { order: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    order: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        order: typeof args.order === 'object'
                ? args.order.id
                : args.order,
                }

    return settle.definition.url
            .replace('{order}', parsedArgs.order.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Sales\Http\Controllers\OpenOrderController::settle
 * @see app/Modules/Sales/Http/Controllers/OpenOrderController.php:108
 * @route '/open-orders/{order}/settle'
 */
settle.post = (args: { order: string | { id: string } } | [order: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: settle.url(args, options),
    method: 'post',
})

    /**
* @see \App\Modules\Sales\Http\Controllers\OpenOrderController::settle
 * @see app/Modules/Sales/Http/Controllers/OpenOrderController.php:108
 * @route '/open-orders/{order}/settle'
 */
    const settleForm = (args: { order: string | { id: string } } | [order: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: settle.url(args, options),
        method: 'post',
    })

            /**
* @see \App\Modules\Sales\Http\Controllers\OpenOrderController::settle
 * @see app/Modules/Sales/Http/Controllers/OpenOrderController.php:108
 * @route '/open-orders/{order}/settle'
 */
        settleForm.post = (args: { order: string | { id: string } } | [order: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: settle.url(args, options),
            method: 'post',
        })
    
    settle.form = settleForm
/**
* @see \App\Modules\Sales\Http\Controllers\OpenOrderController::confirm
 * @see app/Modules/Sales/Http/Controllers/OpenOrderController.php:145
 * @route '/open-orders/{order}/confirm'
 */
export const confirm = (args: { order: string | { id: string } } | [order: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: confirm.url(args, options),
    method: 'post',
})

confirm.definition = {
    methods: ["post"],
    url: '/open-orders/{order}/confirm',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Modules\Sales\Http\Controllers\OpenOrderController::confirm
 * @see app/Modules/Sales/Http/Controllers/OpenOrderController.php:145
 * @route '/open-orders/{order}/confirm'
 */
confirm.url = (args: { order: string | { id: string } } | [order: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { order: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { order: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    order: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        order: typeof args.order === 'object'
                ? args.order.id
                : args.order,
                }

    return confirm.definition.url
            .replace('{order}', parsedArgs.order.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Sales\Http\Controllers\OpenOrderController::confirm
 * @see app/Modules/Sales/Http/Controllers/OpenOrderController.php:145
 * @route '/open-orders/{order}/confirm'
 */
confirm.post = (args: { order: string | { id: string } } | [order: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: confirm.url(args, options),
    method: 'post',
})

    /**
* @see \App\Modules\Sales\Http\Controllers\OpenOrderController::confirm
 * @see app/Modules/Sales/Http/Controllers/OpenOrderController.php:145
 * @route '/open-orders/{order}/confirm'
 */
    const confirmForm = (args: { order: string | { id: string } } | [order: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: confirm.url(args, options),
        method: 'post',
    })

            /**
* @see \App\Modules\Sales\Http\Controllers\OpenOrderController::confirm
 * @see app/Modules/Sales/Http/Controllers/OpenOrderController.php:145
 * @route '/open-orders/{order}/confirm'
 */
        confirmForm.post = (args: { order: string | { id: string } } | [order: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: confirm.url(args, options),
            method: 'post',
        })
    
    confirm.form = confirmForm
/**
* @see \App\Modules\Sales\Http\Controllers\OpenOrderController::cancel
 * @see app/Modules/Sales/Http/Controllers/OpenOrderController.php:164
 * @route '/open-orders/{order}/cancel'
 */
export const cancel = (args: { order: string | { id: string } } | [order: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: cancel.url(args, options),
    method: 'post',
})

cancel.definition = {
    methods: ["post"],
    url: '/open-orders/{order}/cancel',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Modules\Sales\Http\Controllers\OpenOrderController::cancel
 * @see app/Modules/Sales/Http/Controllers/OpenOrderController.php:164
 * @route '/open-orders/{order}/cancel'
 */
cancel.url = (args: { order: string | { id: string } } | [order: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { order: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { order: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    order: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        order: typeof args.order === 'object'
                ? args.order.id
                : args.order,
                }

    return cancel.definition.url
            .replace('{order}', parsedArgs.order.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Sales\Http\Controllers\OpenOrderController::cancel
 * @see app/Modules/Sales/Http/Controllers/OpenOrderController.php:164
 * @route '/open-orders/{order}/cancel'
 */
cancel.post = (args: { order: string | { id: string } } | [order: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: cancel.url(args, options),
    method: 'post',
})

    /**
* @see \App\Modules\Sales\Http\Controllers\OpenOrderController::cancel
 * @see app/Modules/Sales/Http/Controllers/OpenOrderController.php:164
 * @route '/open-orders/{order}/cancel'
 */
    const cancelForm = (args: { order: string | { id: string } } | [order: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: cancel.url(args, options),
        method: 'post',
    })

            /**
* @see \App\Modules\Sales\Http\Controllers\OpenOrderController::cancel
 * @see app/Modules/Sales/Http/Controllers/OpenOrderController.php:164
 * @route '/open-orders/{order}/cancel'
 */
        cancelForm.post = (args: { order: string | { id: string } } | [order: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: cancel.url(args, options),
            method: 'post',
        })
    
    cancel.form = cancelForm
const OpenOrderController = { index, store, settle, confirm, cancel }

export default OpenOrderController
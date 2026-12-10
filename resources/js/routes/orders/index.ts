import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition, applyUrlDefaults } from './../../wayfinder'
/**
* @see \App\Modules\Sales\Http\Controllers\OrderController::index
 * @see app/Modules/Sales/Http/Controllers/OrderController.php:26
 * @route '/orders'
 */
export const index = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: index.url(options),
    method: 'get',
})

index.definition = {
    methods: ["get","head"],
    url: '/orders',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Modules\Sales\Http\Controllers\OrderController::index
 * @see app/Modules/Sales/Http/Controllers/OrderController.php:26
 * @route '/orders'
 */
index.url = (options?: RouteQueryOptions) => {
    return index.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Sales\Http\Controllers\OrderController::index
 * @see app/Modules/Sales/Http/Controllers/OrderController.php:26
 * @route '/orders'
 */
index.get = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: index.url(options),
    method: 'get',
})
/**
* @see \App\Modules\Sales\Http\Controllers\OrderController::index
 * @see app/Modules/Sales/Http/Controllers/OrderController.php:26
 * @route '/orders'
 */
index.head = (options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: index.url(options),
    method: 'head',
})

    /**
* @see \App\Modules\Sales\Http\Controllers\OrderController::index
 * @see app/Modules/Sales/Http/Controllers/OrderController.php:26
 * @route '/orders'
 */
    const indexForm = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: index.url(options),
        method: 'get',
    })

            /**
* @see \App\Modules\Sales\Http\Controllers\OrderController::index
 * @see app/Modules/Sales/Http/Controllers/OrderController.php:26
 * @route '/orders'
 */
        indexForm.get = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: index.url(options),
            method: 'get',
        })
            /**
* @see \App\Modules\Sales\Http\Controllers\OrderController::index
 * @see app/Modules/Sales/Http/Controllers/OrderController.php:26
 * @route '/orders'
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
* @see \App\Modules\Sales\Http\Controllers\OrderController::show
 * @see app/Modules/Sales/Http/Controllers/OrderController.php:87
 * @route '/orders/{order}'
 */
export const show = (args: { order: string | { id: string } } | [order: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: show.url(args, options),
    method: 'get',
})

show.definition = {
    methods: ["get","head"],
    url: '/orders/{order}',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Modules\Sales\Http\Controllers\OrderController::show
 * @see app/Modules/Sales/Http/Controllers/OrderController.php:87
 * @route '/orders/{order}'
 */
show.url = (args: { order: string | { id: string } } | [order: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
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

    return show.definition.url
            .replace('{order}', parsedArgs.order.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Sales\Http\Controllers\OrderController::show
 * @see app/Modules/Sales/Http/Controllers/OrderController.php:87
 * @route '/orders/{order}'
 */
show.get = (args: { order: string | { id: string } } | [order: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: show.url(args, options),
    method: 'get',
})
/**
* @see \App\Modules\Sales\Http\Controllers\OrderController::show
 * @see app/Modules/Sales/Http/Controllers/OrderController.php:87
 * @route '/orders/{order}'
 */
show.head = (args: { order: string | { id: string } } | [order: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: show.url(args, options),
    method: 'head',
})

    /**
* @see \App\Modules\Sales\Http\Controllers\OrderController::show
 * @see app/Modules/Sales/Http/Controllers/OrderController.php:87
 * @route '/orders/{order}'
 */
    const showForm = (args: { order: string | { id: string } } | [order: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: show.url(args, options),
        method: 'get',
    })

            /**
* @see \App\Modules\Sales\Http\Controllers\OrderController::show
 * @see app/Modules/Sales/Http/Controllers/OrderController.php:87
 * @route '/orders/{order}'
 */
        showForm.get = (args: { order: string | { id: string } } | [order: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: show.url(args, options),
            method: 'get',
        })
            /**
* @see \App\Modules\Sales\Http\Controllers\OrderController::show
 * @see app/Modules/Sales/Http/Controllers/OrderController.php:87
 * @route '/orders/{order}'
 */
        showForm.head = (args: { order: string | { id: string } } | [order: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: show.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'HEAD',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'get',
        })
    
    show.form = showForm
/**
* @see \App\Modules\Sales\Http\Controllers\OrderController::receipt
 * @see app/Modules/Sales/Http/Controllers/OrderController.php:105
 * @route '/orders/{order}/receipt'
 */
export const receipt = (args: { order: string | { id: string } } | [order: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: receipt.url(args, options),
    method: 'get',
})

receipt.definition = {
    methods: ["get","head"],
    url: '/orders/{order}/receipt',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Modules\Sales\Http\Controllers\OrderController::receipt
 * @see app/Modules/Sales/Http/Controllers/OrderController.php:105
 * @route '/orders/{order}/receipt'
 */
receipt.url = (args: { order: string | { id: string } } | [order: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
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

    return receipt.definition.url
            .replace('{order}', parsedArgs.order.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Sales\Http\Controllers\OrderController::receipt
 * @see app/Modules/Sales/Http/Controllers/OrderController.php:105
 * @route '/orders/{order}/receipt'
 */
receipt.get = (args: { order: string | { id: string } } | [order: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: receipt.url(args, options),
    method: 'get',
})
/**
* @see \App\Modules\Sales\Http\Controllers\OrderController::receipt
 * @see app/Modules/Sales/Http/Controllers/OrderController.php:105
 * @route '/orders/{order}/receipt'
 */
receipt.head = (args: { order: string | { id: string } } | [order: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: receipt.url(args, options),
    method: 'head',
})

    /**
* @see \App\Modules\Sales\Http\Controllers\OrderController::receipt
 * @see app/Modules/Sales/Http/Controllers/OrderController.php:105
 * @route '/orders/{order}/receipt'
 */
    const receiptForm = (args: { order: string | { id: string } } | [order: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: receipt.url(args, options),
        method: 'get',
    })

            /**
* @see \App\Modules\Sales\Http\Controllers\OrderController::receipt
 * @see app/Modules/Sales/Http/Controllers/OrderController.php:105
 * @route '/orders/{order}/receipt'
 */
        receiptForm.get = (args: { order: string | { id: string } } | [order: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: receipt.url(args, options),
            method: 'get',
        })
            /**
* @see \App\Modules\Sales\Http\Controllers\OrderController::receipt
 * @see app/Modules/Sales/Http/Controllers/OrderController.php:105
 * @route '/orders/{order}/receipt'
 */
        receiptForm.head = (args: { order: string | { id: string } } | [order: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: receipt.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'HEAD',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'get',
        })
    
    receipt.form = receiptForm
/**
* @see \App\Modules\Sales\Http\Controllers\OrderController::voidMethod
 * @see app/Modules/Sales/Http/Controllers/OrderController.php:150
 * @route '/orders/{order}/void'
 */
export const voidMethod = (args: { order: string | { id: string } } | [order: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: voidMethod.url(args, options),
    method: 'post',
})

voidMethod.definition = {
    methods: ["post"],
    url: '/orders/{order}/void',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Modules\Sales\Http\Controllers\OrderController::voidMethod
 * @see app/Modules/Sales/Http/Controllers/OrderController.php:150
 * @route '/orders/{order}/void'
 */
voidMethod.url = (args: { order: string | { id: string } } | [order: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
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

    return voidMethod.definition.url
            .replace('{order}', parsedArgs.order.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Sales\Http\Controllers\OrderController::voidMethod
 * @see app/Modules/Sales/Http/Controllers/OrderController.php:150
 * @route '/orders/{order}/void'
 */
voidMethod.post = (args: { order: string | { id: string } } | [order: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: voidMethod.url(args, options),
    method: 'post',
})

    /**
* @see \App\Modules\Sales\Http\Controllers\OrderController::voidMethod
 * @see app/Modules/Sales/Http/Controllers/OrderController.php:150
 * @route '/orders/{order}/void'
 */
    const voidMethodForm = (args: { order: string | { id: string } } | [order: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: voidMethod.url(args, options),
        method: 'post',
    })

            /**
* @see \App\Modules\Sales\Http\Controllers\OrderController::voidMethod
 * @see app/Modules/Sales/Http/Controllers/OrderController.php:150
 * @route '/orders/{order}/void'
 */
        voidMethodForm.post = (args: { order: string | { id: string } } | [order: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: voidMethod.url(args, options),
            method: 'post',
        })
    
    voidMethod.form = voidMethodForm
/**
* @see \App\Modules\Sales\Http\Controllers\OrderController::refund
 * @see app/Modules/Sales/Http/Controllers/OrderController.php:124
 * @route '/orders/{order}/refund'
 */
export const refund = (args: { order: string | { id: string } } | [order: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: refund.url(args, options),
    method: 'post',
})

refund.definition = {
    methods: ["post"],
    url: '/orders/{order}/refund',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Modules\Sales\Http\Controllers\OrderController::refund
 * @see app/Modules/Sales/Http/Controllers/OrderController.php:124
 * @route '/orders/{order}/refund'
 */
refund.url = (args: { order: string | { id: string } } | [order: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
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

    return refund.definition.url
            .replace('{order}', parsedArgs.order.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Sales\Http\Controllers\OrderController::refund
 * @see app/Modules/Sales/Http/Controllers/OrderController.php:124
 * @route '/orders/{order}/refund'
 */
refund.post = (args: { order: string | { id: string } } | [order: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: refund.url(args, options),
    method: 'post',
})

    /**
* @see \App\Modules\Sales\Http\Controllers\OrderController::refund
 * @see app/Modules/Sales/Http/Controllers/OrderController.php:124
 * @route '/orders/{order}/refund'
 */
    const refundForm = (args: { order: string | { id: string } } | [order: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: refund.url(args, options),
        method: 'post',
    })

            /**
* @see \App\Modules\Sales\Http\Controllers\OrderController::refund
 * @see app/Modules/Sales/Http/Controllers/OrderController.php:124
 * @route '/orders/{order}/refund'
 */
        refundForm.post = (args: { order: string | { id: string } } | [order: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: refund.url(args, options),
            method: 'post',
        })
    
    refund.form = refundForm
const orders = {
    index: Object.assign(index, index),
show: Object.assign(show, show),
receipt: Object.assign(receipt, receipt),
void: Object.assign(voidMethod, voidMethod),
refund: Object.assign(refund, refund),
}

export default orders
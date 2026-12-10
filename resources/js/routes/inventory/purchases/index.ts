import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition, applyUrlDefaults } from './../../../wayfinder'
/**
* @see \App\Modules\Inventory\Http\Controllers\PurchaseOrderController::index
 * @see app/Modules/Inventory/Http/Controllers/PurchaseOrderController.php:33
 * @route '/inventory/purchases'
 */
export const index = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: index.url(options),
    method: 'get',
})

index.definition = {
    methods: ["get","head"],
    url: '/inventory/purchases',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Modules\Inventory\Http\Controllers\PurchaseOrderController::index
 * @see app/Modules/Inventory/Http/Controllers/PurchaseOrderController.php:33
 * @route '/inventory/purchases'
 */
index.url = (options?: RouteQueryOptions) => {
    return index.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Inventory\Http\Controllers\PurchaseOrderController::index
 * @see app/Modules/Inventory/Http/Controllers/PurchaseOrderController.php:33
 * @route '/inventory/purchases'
 */
index.get = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: index.url(options),
    method: 'get',
})
/**
* @see \App\Modules\Inventory\Http\Controllers\PurchaseOrderController::index
 * @see app/Modules/Inventory/Http/Controllers/PurchaseOrderController.php:33
 * @route '/inventory/purchases'
 */
index.head = (options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: index.url(options),
    method: 'head',
})

    /**
* @see \App\Modules\Inventory\Http\Controllers\PurchaseOrderController::index
 * @see app/Modules/Inventory/Http/Controllers/PurchaseOrderController.php:33
 * @route '/inventory/purchases'
 */
    const indexForm = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: index.url(options),
        method: 'get',
    })

            /**
* @see \App\Modules\Inventory\Http\Controllers\PurchaseOrderController::index
 * @see app/Modules/Inventory/Http/Controllers/PurchaseOrderController.php:33
 * @route '/inventory/purchases'
 */
        indexForm.get = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: index.url(options),
            method: 'get',
        })
            /**
* @see \App\Modules\Inventory\Http\Controllers\PurchaseOrderController::index
 * @see app/Modules/Inventory/Http/Controllers/PurchaseOrderController.php:33
 * @route '/inventory/purchases'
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
* @see \App\Modules\Inventory\Http\Controllers\PurchaseOrderController::create
 * @see app/Modules/Inventory/Http/Controllers/PurchaseOrderController.php:69
 * @route '/inventory/purchases/create'
 */
export const create = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: create.url(options),
    method: 'get',
})

create.definition = {
    methods: ["get","head"],
    url: '/inventory/purchases/create',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Modules\Inventory\Http\Controllers\PurchaseOrderController::create
 * @see app/Modules/Inventory/Http/Controllers/PurchaseOrderController.php:69
 * @route '/inventory/purchases/create'
 */
create.url = (options?: RouteQueryOptions) => {
    return create.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Inventory\Http\Controllers\PurchaseOrderController::create
 * @see app/Modules/Inventory/Http/Controllers/PurchaseOrderController.php:69
 * @route '/inventory/purchases/create'
 */
create.get = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: create.url(options),
    method: 'get',
})
/**
* @see \App\Modules\Inventory\Http\Controllers\PurchaseOrderController::create
 * @see app/Modules/Inventory/Http/Controllers/PurchaseOrderController.php:69
 * @route '/inventory/purchases/create'
 */
create.head = (options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: create.url(options),
    method: 'head',
})

    /**
* @see \App\Modules\Inventory\Http\Controllers\PurchaseOrderController::create
 * @see app/Modules/Inventory/Http/Controllers/PurchaseOrderController.php:69
 * @route '/inventory/purchases/create'
 */
    const createForm = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: create.url(options),
        method: 'get',
    })

            /**
* @see \App\Modules\Inventory\Http\Controllers\PurchaseOrderController::create
 * @see app/Modules/Inventory/Http/Controllers/PurchaseOrderController.php:69
 * @route '/inventory/purchases/create'
 */
        createForm.get = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: create.url(options),
            method: 'get',
        })
            /**
* @see \App\Modules\Inventory\Http\Controllers\PurchaseOrderController::create
 * @see app/Modules/Inventory/Http/Controllers/PurchaseOrderController.php:69
 * @route '/inventory/purchases/create'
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
* @see \App\Modules\Inventory\Http\Controllers\PurchaseOrderController::store
 * @see app/Modules/Inventory/Http/Controllers/PurchaseOrderController.php:87
 * @route '/inventory/purchases'
 */
export const store = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(options),
    method: 'post',
})

store.definition = {
    methods: ["post"],
    url: '/inventory/purchases',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Modules\Inventory\Http\Controllers\PurchaseOrderController::store
 * @see app/Modules/Inventory/Http/Controllers/PurchaseOrderController.php:87
 * @route '/inventory/purchases'
 */
store.url = (options?: RouteQueryOptions) => {
    return store.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Inventory\Http\Controllers\PurchaseOrderController::store
 * @see app/Modules/Inventory/Http/Controllers/PurchaseOrderController.php:87
 * @route '/inventory/purchases'
 */
store.post = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(options),
    method: 'post',
})

    /**
* @see \App\Modules\Inventory\Http\Controllers\PurchaseOrderController::store
 * @see app/Modules/Inventory/Http/Controllers/PurchaseOrderController.php:87
 * @route '/inventory/purchases'
 */
    const storeForm = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: store.url(options),
        method: 'post',
    })

            /**
* @see \App\Modules\Inventory\Http\Controllers\PurchaseOrderController::store
 * @see app/Modules/Inventory/Http/Controllers/PurchaseOrderController.php:87
 * @route '/inventory/purchases'
 */
        storeForm.post = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: store.url(options),
            method: 'post',
        })
    
    store.form = storeForm
/**
* @see \App\Modules\Inventory\Http\Controllers\PurchaseOrderController::show
 * @see app/Modules/Inventory/Http/Controllers/PurchaseOrderController.php:135
 * @route '/inventory/purchases/{order}'
 */
export const show = (args: { order: string | { id: string } } | [order: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: show.url(args, options),
    method: 'get',
})

show.definition = {
    methods: ["get","head"],
    url: '/inventory/purchases/{order}',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Modules\Inventory\Http\Controllers\PurchaseOrderController::show
 * @see app/Modules/Inventory/Http/Controllers/PurchaseOrderController.php:135
 * @route '/inventory/purchases/{order}'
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
* @see \App\Modules\Inventory\Http\Controllers\PurchaseOrderController::show
 * @see app/Modules/Inventory/Http/Controllers/PurchaseOrderController.php:135
 * @route '/inventory/purchases/{order}'
 */
show.get = (args: { order: string | { id: string } } | [order: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: show.url(args, options),
    method: 'get',
})
/**
* @see \App\Modules\Inventory\Http\Controllers\PurchaseOrderController::show
 * @see app/Modules/Inventory/Http/Controllers/PurchaseOrderController.php:135
 * @route '/inventory/purchases/{order}'
 */
show.head = (args: { order: string | { id: string } } | [order: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: show.url(args, options),
    method: 'head',
})

    /**
* @see \App\Modules\Inventory\Http\Controllers\PurchaseOrderController::show
 * @see app/Modules/Inventory/Http/Controllers/PurchaseOrderController.php:135
 * @route '/inventory/purchases/{order}'
 */
    const showForm = (args: { order: string | { id: string } } | [order: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: show.url(args, options),
        method: 'get',
    })

            /**
* @see \App\Modules\Inventory\Http\Controllers\PurchaseOrderController::show
 * @see app/Modules/Inventory/Http/Controllers/PurchaseOrderController.php:135
 * @route '/inventory/purchases/{order}'
 */
        showForm.get = (args: { order: string | { id: string } } | [order: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: show.url(args, options),
            method: 'get',
        })
            /**
* @see \App\Modules\Inventory\Http\Controllers\PurchaseOrderController::show
 * @see app/Modules/Inventory/Http/Controllers/PurchaseOrderController.php:135
 * @route '/inventory/purchases/{order}'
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
* @see \App\Modules\Inventory\Http\Controllers\PurchaseOrderController::receive
 * @see app/Modules/Inventory/Http/Controllers/PurchaseOrderController.php:188
 * @route '/inventory/purchases/{order}/receive'
 */
export const receive = (args: { order: string | { id: string } } | [order: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: receive.url(args, options),
    method: 'post',
})

receive.definition = {
    methods: ["post"],
    url: '/inventory/purchases/{order}/receive',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Modules\Inventory\Http\Controllers\PurchaseOrderController::receive
 * @see app/Modules/Inventory/Http/Controllers/PurchaseOrderController.php:188
 * @route '/inventory/purchases/{order}/receive'
 */
receive.url = (args: { order: string | { id: string } } | [order: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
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

    return receive.definition.url
            .replace('{order}', parsedArgs.order.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Inventory\Http\Controllers\PurchaseOrderController::receive
 * @see app/Modules/Inventory/Http/Controllers/PurchaseOrderController.php:188
 * @route '/inventory/purchases/{order}/receive'
 */
receive.post = (args: { order: string | { id: string } } | [order: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: receive.url(args, options),
    method: 'post',
})

    /**
* @see \App\Modules\Inventory\Http\Controllers\PurchaseOrderController::receive
 * @see app/Modules/Inventory/Http/Controllers/PurchaseOrderController.php:188
 * @route '/inventory/purchases/{order}/receive'
 */
    const receiveForm = (args: { order: string | { id: string } } | [order: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: receive.url(args, options),
        method: 'post',
    })

            /**
* @see \App\Modules\Inventory\Http\Controllers\PurchaseOrderController::receive
 * @see app/Modules/Inventory/Http/Controllers/PurchaseOrderController.php:188
 * @route '/inventory/purchases/{order}/receive'
 */
        receiveForm.post = (args: { order: string | { id: string } } | [order: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: receive.url(args, options),
            method: 'post',
        })
    
    receive.form = receiveForm
/**
* @see \App\Modules\Inventory\Http\Controllers\PurchaseOrderController::end
 * @see app/Modules/Inventory/Http/Controllers/PurchaseOrderController.php:216
 * @route '/inventory/purchases/{order}/end'
 */
export const end = (args: { order: string | { id: string } } | [order: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: end.url(args, options),
    method: 'post',
})

end.definition = {
    methods: ["post"],
    url: '/inventory/purchases/{order}/end',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Modules\Inventory\Http\Controllers\PurchaseOrderController::end
 * @see app/Modules/Inventory/Http/Controllers/PurchaseOrderController.php:216
 * @route '/inventory/purchases/{order}/end'
 */
end.url = (args: { order: string | { id: string } } | [order: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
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

    return end.definition.url
            .replace('{order}', parsedArgs.order.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Inventory\Http\Controllers\PurchaseOrderController::end
 * @see app/Modules/Inventory/Http/Controllers/PurchaseOrderController.php:216
 * @route '/inventory/purchases/{order}/end'
 */
end.post = (args: { order: string | { id: string } } | [order: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: end.url(args, options),
    method: 'post',
})

    /**
* @see \App\Modules\Inventory\Http\Controllers\PurchaseOrderController::end
 * @see app/Modules/Inventory/Http/Controllers/PurchaseOrderController.php:216
 * @route '/inventory/purchases/{order}/end'
 */
    const endForm = (args: { order: string | { id: string } } | [order: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: end.url(args, options),
        method: 'post',
    })

            /**
* @see \App\Modules\Inventory\Http\Controllers\PurchaseOrderController::end
 * @see app/Modules/Inventory/Http/Controllers/PurchaseOrderController.php:216
 * @route '/inventory/purchases/{order}/end'
 */
        endForm.post = (args: { order: string | { id: string } } | [order: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: end.url(args, options),
            method: 'post',
        })
    
    end.form = endForm
const purchases = {
    index: Object.assign(index, index),
create: Object.assign(create, create),
store: Object.assign(store, store),
show: Object.assign(show, show),
receive: Object.assign(receive, receive),
end: Object.assign(end, end),
}

export default purchases
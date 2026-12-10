import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition, applyUrlDefaults } from './../../../wayfinder'
/**
* @see \App\Modules\Inventory\Http\Controllers\StockTransferController::index
 * @see app/Modules/Inventory/Http/Controllers/StockTransferController.php:28
 * @route '/inventory/transfers'
 */
export const index = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: index.url(options),
    method: 'get',
})

index.definition = {
    methods: ["get","head"],
    url: '/inventory/transfers',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Modules\Inventory\Http\Controllers\StockTransferController::index
 * @see app/Modules/Inventory/Http/Controllers/StockTransferController.php:28
 * @route '/inventory/transfers'
 */
index.url = (options?: RouteQueryOptions) => {
    return index.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Inventory\Http\Controllers\StockTransferController::index
 * @see app/Modules/Inventory/Http/Controllers/StockTransferController.php:28
 * @route '/inventory/transfers'
 */
index.get = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: index.url(options),
    method: 'get',
})
/**
* @see \App\Modules\Inventory\Http\Controllers\StockTransferController::index
 * @see app/Modules/Inventory/Http/Controllers/StockTransferController.php:28
 * @route '/inventory/transfers'
 */
index.head = (options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: index.url(options),
    method: 'head',
})

    /**
* @see \App\Modules\Inventory\Http\Controllers\StockTransferController::index
 * @see app/Modules/Inventory/Http/Controllers/StockTransferController.php:28
 * @route '/inventory/transfers'
 */
    const indexForm = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: index.url(options),
        method: 'get',
    })

            /**
* @see \App\Modules\Inventory\Http\Controllers\StockTransferController::index
 * @see app/Modules/Inventory/Http/Controllers/StockTransferController.php:28
 * @route '/inventory/transfers'
 */
        indexForm.get = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: index.url(options),
            method: 'get',
        })
            /**
* @see \App\Modules\Inventory\Http\Controllers\StockTransferController::index
 * @see app/Modules/Inventory/Http/Controllers/StockTransferController.php:28
 * @route '/inventory/transfers'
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
* @see \App\Modules\Inventory\Http\Controllers\StockTransferController::create
 * @see app/Modules/Inventory/Http/Controllers/StockTransferController.php:61
 * @route '/inventory/transfers/create'
 */
export const create = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: create.url(options),
    method: 'get',
})

create.definition = {
    methods: ["get","head"],
    url: '/inventory/transfers/create',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Modules\Inventory\Http\Controllers\StockTransferController::create
 * @see app/Modules/Inventory/Http/Controllers/StockTransferController.php:61
 * @route '/inventory/transfers/create'
 */
create.url = (options?: RouteQueryOptions) => {
    return create.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Inventory\Http\Controllers\StockTransferController::create
 * @see app/Modules/Inventory/Http/Controllers/StockTransferController.php:61
 * @route '/inventory/transfers/create'
 */
create.get = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: create.url(options),
    method: 'get',
})
/**
* @see \App\Modules\Inventory\Http\Controllers\StockTransferController::create
 * @see app/Modules/Inventory/Http/Controllers/StockTransferController.php:61
 * @route '/inventory/transfers/create'
 */
create.head = (options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: create.url(options),
    method: 'head',
})

    /**
* @see \App\Modules\Inventory\Http\Controllers\StockTransferController::create
 * @see app/Modules/Inventory/Http/Controllers/StockTransferController.php:61
 * @route '/inventory/transfers/create'
 */
    const createForm = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: create.url(options),
        method: 'get',
    })

            /**
* @see \App\Modules\Inventory\Http\Controllers\StockTransferController::create
 * @see app/Modules/Inventory/Http/Controllers/StockTransferController.php:61
 * @route '/inventory/transfers/create'
 */
        createForm.get = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: create.url(options),
            method: 'get',
        })
            /**
* @see \App\Modules\Inventory\Http\Controllers\StockTransferController::create
 * @see app/Modules/Inventory/Http/Controllers/StockTransferController.php:61
 * @route '/inventory/transfers/create'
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
* @see \App\Modules\Inventory\Http\Controllers\StockTransferController::store
 * @see app/Modules/Inventory/Http/Controllers/StockTransferController.php:79
 * @route '/inventory/transfers'
 */
export const store = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(options),
    method: 'post',
})

store.definition = {
    methods: ["post"],
    url: '/inventory/transfers',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Modules\Inventory\Http\Controllers\StockTransferController::store
 * @see app/Modules/Inventory/Http/Controllers/StockTransferController.php:79
 * @route '/inventory/transfers'
 */
store.url = (options?: RouteQueryOptions) => {
    return store.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Inventory\Http\Controllers\StockTransferController::store
 * @see app/Modules/Inventory/Http/Controllers/StockTransferController.php:79
 * @route '/inventory/transfers'
 */
store.post = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(options),
    method: 'post',
})

    /**
* @see \App\Modules\Inventory\Http\Controllers\StockTransferController::store
 * @see app/Modules/Inventory/Http/Controllers/StockTransferController.php:79
 * @route '/inventory/transfers'
 */
    const storeForm = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: store.url(options),
        method: 'post',
    })

            /**
* @see \App\Modules\Inventory\Http\Controllers\StockTransferController::store
 * @see app/Modules/Inventory/Http/Controllers/StockTransferController.php:79
 * @route '/inventory/transfers'
 */
        storeForm.post = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: store.url(options),
            method: 'post',
        })
    
    store.form = storeForm
/**
* @see \App\Modules\Inventory\Http\Controllers\StockTransferController::show
 * @see app/Modules/Inventory/Http/Controllers/StockTransferController.php:119
 * @route '/inventory/transfers/{transfer}'
 */
export const show = (args: { transfer: string | { id: string } } | [transfer: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: show.url(args, options),
    method: 'get',
})

show.definition = {
    methods: ["get","head"],
    url: '/inventory/transfers/{transfer}',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Modules\Inventory\Http\Controllers\StockTransferController::show
 * @see app/Modules/Inventory/Http/Controllers/StockTransferController.php:119
 * @route '/inventory/transfers/{transfer}'
 */
show.url = (args: { transfer: string | { id: string } } | [transfer: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { transfer: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { transfer: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    transfer: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        transfer: typeof args.transfer === 'object'
                ? args.transfer.id
                : args.transfer,
                }

    return show.definition.url
            .replace('{transfer}', parsedArgs.transfer.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Inventory\Http\Controllers\StockTransferController::show
 * @see app/Modules/Inventory/Http/Controllers/StockTransferController.php:119
 * @route '/inventory/transfers/{transfer}'
 */
show.get = (args: { transfer: string | { id: string } } | [transfer: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: show.url(args, options),
    method: 'get',
})
/**
* @see \App\Modules\Inventory\Http\Controllers\StockTransferController::show
 * @see app/Modules/Inventory/Http/Controllers/StockTransferController.php:119
 * @route '/inventory/transfers/{transfer}'
 */
show.head = (args: { transfer: string | { id: string } } | [transfer: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: show.url(args, options),
    method: 'head',
})

    /**
* @see \App\Modules\Inventory\Http\Controllers\StockTransferController::show
 * @see app/Modules/Inventory/Http/Controllers/StockTransferController.php:119
 * @route '/inventory/transfers/{transfer}'
 */
    const showForm = (args: { transfer: string | { id: string } } | [transfer: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: show.url(args, options),
        method: 'get',
    })

            /**
* @see \App\Modules\Inventory\Http\Controllers\StockTransferController::show
 * @see app/Modules/Inventory/Http/Controllers/StockTransferController.php:119
 * @route '/inventory/transfers/{transfer}'
 */
        showForm.get = (args: { transfer: string | { id: string } } | [transfer: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: show.url(args, options),
            method: 'get',
        })
            /**
* @see \App\Modules\Inventory\Http\Controllers\StockTransferController::show
 * @see app/Modules/Inventory/Http/Controllers/StockTransferController.php:119
 * @route '/inventory/transfers/{transfer}'
 */
        showForm.head = (args: { transfer: string | { id: string } } | [transfer: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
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
* @see \App\Modules\Inventory\Http\Controllers\StockTransferController::receive
 * @see app/Modules/Inventory/Http/Controllers/StockTransferController.php:159
 * @route '/inventory/transfers/{transfer}/receive'
 */
export const receive = (args: { transfer: string | { id: string } } | [transfer: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: receive.url(args, options),
    method: 'post',
})

receive.definition = {
    methods: ["post"],
    url: '/inventory/transfers/{transfer}/receive',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Modules\Inventory\Http\Controllers\StockTransferController::receive
 * @see app/Modules/Inventory/Http/Controllers/StockTransferController.php:159
 * @route '/inventory/transfers/{transfer}/receive'
 */
receive.url = (args: { transfer: string | { id: string } } | [transfer: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { transfer: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { transfer: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    transfer: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        transfer: typeof args.transfer === 'object'
                ? args.transfer.id
                : args.transfer,
                }

    return receive.definition.url
            .replace('{transfer}', parsedArgs.transfer.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Inventory\Http\Controllers\StockTransferController::receive
 * @see app/Modules/Inventory/Http/Controllers/StockTransferController.php:159
 * @route '/inventory/transfers/{transfer}/receive'
 */
receive.post = (args: { transfer: string | { id: string } } | [transfer: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: receive.url(args, options),
    method: 'post',
})

    /**
* @see \App\Modules\Inventory\Http\Controllers\StockTransferController::receive
 * @see app/Modules/Inventory/Http/Controllers/StockTransferController.php:159
 * @route '/inventory/transfers/{transfer}/receive'
 */
    const receiveForm = (args: { transfer: string | { id: string } } | [transfer: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: receive.url(args, options),
        method: 'post',
    })

            /**
* @see \App\Modules\Inventory\Http\Controllers\StockTransferController::receive
 * @see app/Modules/Inventory/Http/Controllers/StockTransferController.php:159
 * @route '/inventory/transfers/{transfer}/receive'
 */
        receiveForm.post = (args: { transfer: string | { id: string } } | [transfer: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: receive.url(args, options),
            method: 'post',
        })
    
    receive.form = receiveForm
/**
* @see \App\Modules\Inventory\Http\Controllers\StockTransferController::cancel
 * @see app/Modules/Inventory/Http/Controllers/StockTransferController.php:172
 * @route '/inventory/transfers/{transfer}/cancel'
 */
export const cancel = (args: { transfer: string | { id: string } } | [transfer: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: cancel.url(args, options),
    method: 'post',
})

cancel.definition = {
    methods: ["post"],
    url: '/inventory/transfers/{transfer}/cancel',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Modules\Inventory\Http\Controllers\StockTransferController::cancel
 * @see app/Modules/Inventory/Http/Controllers/StockTransferController.php:172
 * @route '/inventory/transfers/{transfer}/cancel'
 */
cancel.url = (args: { transfer: string | { id: string } } | [transfer: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { transfer: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { transfer: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    transfer: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        transfer: typeof args.transfer === 'object'
                ? args.transfer.id
                : args.transfer,
                }

    return cancel.definition.url
            .replace('{transfer}', parsedArgs.transfer.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Inventory\Http\Controllers\StockTransferController::cancel
 * @see app/Modules/Inventory/Http/Controllers/StockTransferController.php:172
 * @route '/inventory/transfers/{transfer}/cancel'
 */
cancel.post = (args: { transfer: string | { id: string } } | [transfer: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: cancel.url(args, options),
    method: 'post',
})

    /**
* @see \App\Modules\Inventory\Http\Controllers\StockTransferController::cancel
 * @see app/Modules/Inventory/Http/Controllers/StockTransferController.php:172
 * @route '/inventory/transfers/{transfer}/cancel'
 */
    const cancelForm = (args: { transfer: string | { id: string } } | [transfer: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: cancel.url(args, options),
        method: 'post',
    })

            /**
* @see \App\Modules\Inventory\Http\Controllers\StockTransferController::cancel
 * @see app/Modules/Inventory/Http/Controllers/StockTransferController.php:172
 * @route '/inventory/transfers/{transfer}/cancel'
 */
        cancelForm.post = (args: { transfer: string | { id: string } } | [transfer: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: cancel.url(args, options),
            method: 'post',
        })
    
    cancel.form = cancelForm
const transfers = {
    index: Object.assign(index, index),
create: Object.assign(create, create),
store: Object.assign(store, store),
show: Object.assign(show, show),
receive: Object.assign(receive, receive),
cancel: Object.assign(cancel, cancel),
}

export default transfers
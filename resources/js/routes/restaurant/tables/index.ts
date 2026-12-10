import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition, applyUrlDefaults } from './../../../wayfinder'
/**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::store
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:134
 * @route '/restaurant/tables'
 */
export const store = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(options),
    method: 'post',
})

store.definition = {
    methods: ["post"],
    url: '/restaurant/tables',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::store
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:134
 * @route '/restaurant/tables'
 */
store.url = (options?: RouteQueryOptions) => {
    return store.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::store
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:134
 * @route '/restaurant/tables'
 */
store.post = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(options),
    method: 'post',
})

    /**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::store
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:134
 * @route '/restaurant/tables'
 */
    const storeForm = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: store.url(options),
        method: 'post',
    })

            /**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::store
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:134
 * @route '/restaurant/tables'
 */
        storeForm.post = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: store.url(options),
            method: 'post',
        })
    
    store.form = storeForm
/**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::update
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:158
 * @route '/restaurant/tables/{table}'
 */
export const update = (args: { table: string | { id: string } } | [table: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'patch'> => ({
    url: update.url(args, options),
    method: 'patch',
})

update.definition = {
    methods: ["patch"],
    url: '/restaurant/tables/{table}',
} satisfies RouteDefinition<["patch"]>

/**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::update
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:158
 * @route '/restaurant/tables/{table}'
 */
update.url = (args: { table: string | { id: string } } | [table: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { table: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { table: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    table: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        table: typeof args.table === 'object'
                ? args.table.id
                : args.table,
                }

    return update.definition.url
            .replace('{table}', parsedArgs.table.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::update
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:158
 * @route '/restaurant/tables/{table}'
 */
update.patch = (args: { table: string | { id: string } } | [table: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'patch'> => ({
    url: update.url(args, options),
    method: 'patch',
})

    /**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::update
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:158
 * @route '/restaurant/tables/{table}'
 */
    const updateForm = (args: { table: string | { id: string } } | [table: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: update.url(args, {
                    [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                        _method: 'PATCH',
                        ...(options?.query ?? options?.mergeQuery ?? {}),
                    }
                }),
        method: 'post',
    })

            /**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::update
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:158
 * @route '/restaurant/tables/{table}'
 */
        updateForm.patch = (args: { table: string | { id: string } } | [table: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: update.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'PATCH',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'post',
        })
    
    update.form = updateForm
/**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::destroy
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:176
 * @route '/restaurant/tables/{table}'
 */
export const destroy = (args: { table: string | { id: string } } | [table: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: destroy.url(args, options),
    method: 'delete',
})

destroy.definition = {
    methods: ["delete"],
    url: '/restaurant/tables/{table}',
} satisfies RouteDefinition<["delete"]>

/**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::destroy
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:176
 * @route '/restaurant/tables/{table}'
 */
destroy.url = (args: { table: string | { id: string } } | [table: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { table: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { table: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    table: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        table: typeof args.table === 'object'
                ? args.table.id
                : args.table,
                }

    return destroy.definition.url
            .replace('{table}', parsedArgs.table.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::destroy
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:176
 * @route '/restaurant/tables/{table}'
 */
destroy.delete = (args: { table: string | { id: string } } | [table: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: destroy.url(args, options),
    method: 'delete',
})

    /**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::destroy
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:176
 * @route '/restaurant/tables/{table}'
 */
    const destroyForm = (args: { table: string | { id: string } } | [table: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: destroy.url(args, {
                    [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                        _method: 'DELETE',
                        ...(options?.query ?? options?.mergeQuery ?? {}),
                    }
                }),
        method: 'post',
    })

            /**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::destroy
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:176
 * @route '/restaurant/tables/{table}'
 */
        destroyForm.delete = (args: { table: string | { id: string } } | [table: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: destroy.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'DELETE',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'post',
        })
    
    destroy.form = destroyForm
/**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::rotate
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:117
 * @route '/restaurant/tables/{table}/rotate-qr'
 */
export const rotate = (args: { table: string | { id: string } } | [table: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: rotate.url(args, options),
    method: 'post',
})

rotate.definition = {
    methods: ["post"],
    url: '/restaurant/tables/{table}/rotate-qr',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::rotate
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:117
 * @route '/restaurant/tables/{table}/rotate-qr'
 */
rotate.url = (args: { table: string | { id: string } } | [table: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { table: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { table: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    table: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        table: typeof args.table === 'object'
                ? args.table.id
                : args.table,
                }

    return rotate.definition.url
            .replace('{table}', parsedArgs.table.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::rotate
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:117
 * @route '/restaurant/tables/{table}/rotate-qr'
 */
rotate.post = (args: { table: string | { id: string } } | [table: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: rotate.url(args, options),
    method: 'post',
})

    /**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::rotate
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:117
 * @route '/restaurant/tables/{table}/rotate-qr'
 */
    const rotateForm = (args: { table: string | { id: string } } | [table: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: rotate.url(args, options),
        method: 'post',
    })

            /**
* @see \App\Modules\Restaurant\Http\Controllers\RestaurantController::rotate
 * @see app/Modules/Restaurant/Http/Controllers/RestaurantController.php:117
 * @route '/restaurant/tables/{table}/rotate-qr'
 */
        rotateForm.post = (args: { table: string | { id: string } } | [table: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: rotate.url(args, options),
            method: 'post',
        })
    
    rotate.form = rotateForm
const tables = {
    store: Object.assign(store, store),
update: Object.assign(update, update),
destroy: Object.assign(destroy, destroy),
rotate: Object.assign(rotate, rotate),
}

export default tables
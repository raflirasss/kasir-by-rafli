import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition, applyUrlDefaults } from './../../../../../../wayfinder'
/**
* @see \App\Modules\Sales\Http\Controllers\ShiftController::index
 * @see app/Modules/Sales/Http/Controllers/ShiftController.php:26
 * @route '/shifts'
 */
export const index = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: index.url(options),
    method: 'get',
})

index.definition = {
    methods: ["get","head"],
    url: '/shifts',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Modules\Sales\Http\Controllers\ShiftController::index
 * @see app/Modules/Sales/Http/Controllers/ShiftController.php:26
 * @route '/shifts'
 */
index.url = (options?: RouteQueryOptions) => {
    return index.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Sales\Http\Controllers\ShiftController::index
 * @see app/Modules/Sales/Http/Controllers/ShiftController.php:26
 * @route '/shifts'
 */
index.get = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: index.url(options),
    method: 'get',
})
/**
* @see \App\Modules\Sales\Http\Controllers\ShiftController::index
 * @see app/Modules/Sales/Http/Controllers/ShiftController.php:26
 * @route '/shifts'
 */
index.head = (options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: index.url(options),
    method: 'head',
})

    /**
* @see \App\Modules\Sales\Http\Controllers\ShiftController::index
 * @see app/Modules/Sales/Http/Controllers/ShiftController.php:26
 * @route '/shifts'
 */
    const indexForm = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: index.url(options),
        method: 'get',
    })

            /**
* @see \App\Modules\Sales\Http\Controllers\ShiftController::index
 * @see app/Modules/Sales/Http/Controllers/ShiftController.php:26
 * @route '/shifts'
 */
        indexForm.get = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: index.url(options),
            method: 'get',
        })
            /**
* @see \App\Modules\Sales\Http\Controllers\ShiftController::index
 * @see app/Modules/Sales/Http/Controllers/ShiftController.php:26
 * @route '/shifts'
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
* @see \App\Modules\Sales\Http\Controllers\ShiftController::store
 * @see app/Modules/Sales/Http/Controllers/ShiftController.php:109
 * @route '/shifts'
 */
export const store = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(options),
    method: 'post',
})

store.definition = {
    methods: ["post"],
    url: '/shifts',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Modules\Sales\Http\Controllers\ShiftController::store
 * @see app/Modules/Sales/Http/Controllers/ShiftController.php:109
 * @route '/shifts'
 */
store.url = (options?: RouteQueryOptions) => {
    return store.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Sales\Http\Controllers\ShiftController::store
 * @see app/Modules/Sales/Http/Controllers/ShiftController.php:109
 * @route '/shifts'
 */
store.post = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(options),
    method: 'post',
})

    /**
* @see \App\Modules\Sales\Http\Controllers\ShiftController::store
 * @see app/Modules/Sales/Http/Controllers/ShiftController.php:109
 * @route '/shifts'
 */
    const storeForm = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: store.url(options),
        method: 'post',
    })

            /**
* @see \App\Modules\Sales\Http\Controllers\ShiftController::store
 * @see app/Modules/Sales/Http/Controllers/ShiftController.php:109
 * @route '/shifts'
 */
        storeForm.post = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: store.url(options),
            method: 'post',
        })
    
    store.form = storeForm
/**
* @see \App\Modules\Sales\Http\Controllers\ShiftController::show
 * @see app/Modules/Sales/Http/Controllers/ShiftController.php:56
 * @route '/shifts/{session}'
 */
export const show = (args: { session: string | { id: string } } | [session: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: show.url(args, options),
    method: 'get',
})

show.definition = {
    methods: ["get","head"],
    url: '/shifts/{session}',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Modules\Sales\Http\Controllers\ShiftController::show
 * @see app/Modules/Sales/Http/Controllers/ShiftController.php:56
 * @route '/shifts/{session}'
 */
show.url = (args: { session: string | { id: string } } | [session: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { session: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { session: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    session: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        session: typeof args.session === 'object'
                ? args.session.id
                : args.session,
                }

    return show.definition.url
            .replace('{session}', parsedArgs.session.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Sales\Http\Controllers\ShiftController::show
 * @see app/Modules/Sales/Http/Controllers/ShiftController.php:56
 * @route '/shifts/{session}'
 */
show.get = (args: { session: string | { id: string } } | [session: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: show.url(args, options),
    method: 'get',
})
/**
* @see \App\Modules\Sales\Http\Controllers\ShiftController::show
 * @see app/Modules/Sales/Http/Controllers/ShiftController.php:56
 * @route '/shifts/{session}'
 */
show.head = (args: { session: string | { id: string } } | [session: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: show.url(args, options),
    method: 'head',
})

    /**
* @see \App\Modules\Sales\Http\Controllers\ShiftController::show
 * @see app/Modules/Sales/Http/Controllers/ShiftController.php:56
 * @route '/shifts/{session}'
 */
    const showForm = (args: { session: string | { id: string } } | [session: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: show.url(args, options),
        method: 'get',
    })

            /**
* @see \App\Modules\Sales\Http\Controllers\ShiftController::show
 * @see app/Modules/Sales/Http/Controllers/ShiftController.php:56
 * @route '/shifts/{session}'
 */
        showForm.get = (args: { session: string | { id: string } } | [session: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: show.url(args, options),
            method: 'get',
        })
            /**
* @see \App\Modules\Sales\Http\Controllers\ShiftController::show
 * @see app/Modules/Sales/Http/Controllers/ShiftController.php:56
 * @route '/shifts/{session}'
 */
        showForm.head = (args: { session: string | { id: string } } | [session: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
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
* @see \App\Modules\Sales\Http\Controllers\ShiftController::movement
 * @see app/Modules/Sales/Http/Controllers/ShiftController.php:131
 * @route '/shifts/{session}/movements'
 */
export const movement = (args: { session: string | { id: string } } | [session: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: movement.url(args, options),
    method: 'post',
})

movement.definition = {
    methods: ["post"],
    url: '/shifts/{session}/movements',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Modules\Sales\Http\Controllers\ShiftController::movement
 * @see app/Modules/Sales/Http/Controllers/ShiftController.php:131
 * @route '/shifts/{session}/movements'
 */
movement.url = (args: { session: string | { id: string } } | [session: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { session: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { session: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    session: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        session: typeof args.session === 'object'
                ? args.session.id
                : args.session,
                }

    return movement.definition.url
            .replace('{session}', parsedArgs.session.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Sales\Http\Controllers\ShiftController::movement
 * @see app/Modules/Sales/Http/Controllers/ShiftController.php:131
 * @route '/shifts/{session}/movements'
 */
movement.post = (args: { session: string | { id: string } } | [session: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: movement.url(args, options),
    method: 'post',
})

    /**
* @see \App\Modules\Sales\Http\Controllers\ShiftController::movement
 * @see app/Modules/Sales/Http/Controllers/ShiftController.php:131
 * @route '/shifts/{session}/movements'
 */
    const movementForm = (args: { session: string | { id: string } } | [session: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: movement.url(args, options),
        method: 'post',
    })

            /**
* @see \App\Modules\Sales\Http\Controllers\ShiftController::movement
 * @see app/Modules/Sales/Http/Controllers/ShiftController.php:131
 * @route '/shifts/{session}/movements'
 */
        movementForm.post = (args: { session: string | { id: string } } | [session: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: movement.url(args, options),
            method: 'post',
        })
    
    movement.form = movementForm
/**
* @see \App\Modules\Sales\Http\Controllers\ShiftController::close
 * @see app/Modules/Sales/Http/Controllers/ShiftController.php:153
 * @route '/shifts/{session}/close'
 */
export const close = (args: { session: string | { id: string } } | [session: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: close.url(args, options),
    method: 'post',
})

close.definition = {
    methods: ["post"],
    url: '/shifts/{session}/close',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Modules\Sales\Http\Controllers\ShiftController::close
 * @see app/Modules/Sales/Http/Controllers/ShiftController.php:153
 * @route '/shifts/{session}/close'
 */
close.url = (args: { session: string | { id: string } } | [session: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { session: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { session: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    session: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        session: typeof args.session === 'object'
                ? args.session.id
                : args.session,
                }

    return close.definition.url
            .replace('{session}', parsedArgs.session.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Sales\Http\Controllers\ShiftController::close
 * @see app/Modules/Sales/Http/Controllers/ShiftController.php:153
 * @route '/shifts/{session}/close'
 */
close.post = (args: { session: string | { id: string } } | [session: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: close.url(args, options),
    method: 'post',
})

    /**
* @see \App\Modules\Sales\Http\Controllers\ShiftController::close
 * @see app/Modules/Sales/Http/Controllers/ShiftController.php:153
 * @route '/shifts/{session}/close'
 */
    const closeForm = (args: { session: string | { id: string } } | [session: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: close.url(args, options),
        method: 'post',
    })

            /**
* @see \App\Modules\Sales\Http\Controllers\ShiftController::close
 * @see app/Modules/Sales/Http/Controllers/ShiftController.php:153
 * @route '/shifts/{session}/close'
 */
        closeForm.post = (args: { session: string | { id: string } } | [session: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: close.url(args, options),
            method: 'post',
        })
    
    close.form = closeForm
const ShiftController = { index, store, show, movement, close }

export default ShiftController
import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition, applyUrlDefaults } from './../../../wayfinder'
/**
* @see \App\Modules\Sales\Http\Controllers\HeldCartController::store
 * @see app/Modules/Sales/Http/Controllers/HeldCartController.php:25
 * @route '/pos/held'
 */
export const store = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(options),
    method: 'post',
})

store.definition = {
    methods: ["post"],
    url: '/pos/held',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Modules\Sales\Http\Controllers\HeldCartController::store
 * @see app/Modules/Sales/Http/Controllers/HeldCartController.php:25
 * @route '/pos/held'
 */
store.url = (options?: RouteQueryOptions) => {
    return store.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Sales\Http\Controllers\HeldCartController::store
 * @see app/Modules/Sales/Http/Controllers/HeldCartController.php:25
 * @route '/pos/held'
 */
store.post = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(options),
    method: 'post',
})

    /**
* @see \App\Modules\Sales\Http\Controllers\HeldCartController::store
 * @see app/Modules/Sales/Http/Controllers/HeldCartController.php:25
 * @route '/pos/held'
 */
    const storeForm = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: store.url(options),
        method: 'post',
    })

            /**
* @see \App\Modules\Sales\Http\Controllers\HeldCartController::store
 * @see app/Modules/Sales/Http/Controllers/HeldCartController.php:25
 * @route '/pos/held'
 */
        storeForm.post = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: store.url(options),
            method: 'post',
        })
    
    store.form = storeForm
/**
* @see \App\Modules\Sales\Http\Controllers\HeldCartController::resume
 * @see app/Modules/Sales/Http/Controllers/HeldCartController.php:59
 * @route '/pos/held/{heldCart}/resume'
 */
export const resume = (args: { heldCart: string | { id: string } } | [heldCart: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: resume.url(args, options),
    method: 'post',
})

resume.definition = {
    methods: ["post"],
    url: '/pos/held/{heldCart}/resume',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Modules\Sales\Http\Controllers\HeldCartController::resume
 * @see app/Modules/Sales/Http/Controllers/HeldCartController.php:59
 * @route '/pos/held/{heldCart}/resume'
 */
resume.url = (args: { heldCart: string | { id: string } } | [heldCart: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { heldCart: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { heldCart: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    heldCart: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        heldCart: typeof args.heldCart === 'object'
                ? args.heldCart.id
                : args.heldCart,
                }

    return resume.definition.url
            .replace('{heldCart}', parsedArgs.heldCart.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Sales\Http\Controllers\HeldCartController::resume
 * @see app/Modules/Sales/Http/Controllers/HeldCartController.php:59
 * @route '/pos/held/{heldCart}/resume'
 */
resume.post = (args: { heldCart: string | { id: string } } | [heldCart: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: resume.url(args, options),
    method: 'post',
})

    /**
* @see \App\Modules\Sales\Http\Controllers\HeldCartController::resume
 * @see app/Modules/Sales/Http/Controllers/HeldCartController.php:59
 * @route '/pos/held/{heldCart}/resume'
 */
    const resumeForm = (args: { heldCart: string | { id: string } } | [heldCart: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: resume.url(args, options),
        method: 'post',
    })

            /**
* @see \App\Modules\Sales\Http\Controllers\HeldCartController::resume
 * @see app/Modules/Sales/Http/Controllers/HeldCartController.php:59
 * @route '/pos/held/{heldCart}/resume'
 */
        resumeForm.post = (args: { heldCart: string | { id: string } } | [heldCart: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: resume.url(args, options),
            method: 'post',
        })
    
    resume.form = resumeForm
/**
* @see \App\Modules\Sales\Http\Controllers\HeldCartController::destroy
 * @see app/Modules/Sales/Http/Controllers/HeldCartController.php:84
 * @route '/pos/held/{heldCart}'
 */
export const destroy = (args: { heldCart: string | { id: string } } | [heldCart: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: destroy.url(args, options),
    method: 'delete',
})

destroy.definition = {
    methods: ["delete"],
    url: '/pos/held/{heldCart}',
} satisfies RouteDefinition<["delete"]>

/**
* @see \App\Modules\Sales\Http\Controllers\HeldCartController::destroy
 * @see app/Modules/Sales/Http/Controllers/HeldCartController.php:84
 * @route '/pos/held/{heldCart}'
 */
destroy.url = (args: { heldCart: string | { id: string } } | [heldCart: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { heldCart: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { heldCart: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    heldCart: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        heldCart: typeof args.heldCart === 'object'
                ? args.heldCart.id
                : args.heldCart,
                }

    return destroy.definition.url
            .replace('{heldCart}', parsedArgs.heldCart.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Sales\Http\Controllers\HeldCartController::destroy
 * @see app/Modules/Sales/Http/Controllers/HeldCartController.php:84
 * @route '/pos/held/{heldCart}'
 */
destroy.delete = (args: { heldCart: string | { id: string } } | [heldCart: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: destroy.url(args, options),
    method: 'delete',
})

    /**
* @see \App\Modules\Sales\Http\Controllers\HeldCartController::destroy
 * @see app/Modules/Sales/Http/Controllers/HeldCartController.php:84
 * @route '/pos/held/{heldCart}'
 */
    const destroyForm = (args: { heldCart: string | { id: string } } | [heldCart: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: destroy.url(args, {
                    [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                        _method: 'DELETE',
                        ...(options?.query ?? options?.mergeQuery ?? {}),
                    }
                }),
        method: 'post',
    })

            /**
* @see \App\Modules\Sales\Http\Controllers\HeldCartController::destroy
 * @see app/Modules/Sales/Http/Controllers/HeldCartController.php:84
 * @route '/pos/held/{heldCart}'
 */
        destroyForm.delete = (args: { heldCart: string | { id: string } } | [heldCart: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: destroy.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'DELETE',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'post',
        })
    
    destroy.form = destroyForm
const held = {
    store: Object.assign(store, store),
resume: Object.assign(resume, resume),
destroy: Object.assign(destroy, destroy),
}

export default held
import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition, applyUrlDefaults } from './../../../../../../wayfinder'
/**
* @see \App\Modules\Sales\Http\Controllers\OfflineSyncController::sync
 * @see app/Modules/Sales/Http/Controllers/OfflineSyncController.php:26
 * @route '/pos/sync'
 */
export const sync = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: sync.url(options),
    method: 'post',
})

sync.definition = {
    methods: ["post"],
    url: '/pos/sync',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Modules\Sales\Http\Controllers\OfflineSyncController::sync
 * @see app/Modules/Sales/Http/Controllers/OfflineSyncController.php:26
 * @route '/pos/sync'
 */
sync.url = (options?: RouteQueryOptions) => {
    return sync.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Sales\Http\Controllers\OfflineSyncController::sync
 * @see app/Modules/Sales/Http/Controllers/OfflineSyncController.php:26
 * @route '/pos/sync'
 */
sync.post = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: sync.url(options),
    method: 'post',
})

    /**
* @see \App\Modules\Sales\Http\Controllers\OfflineSyncController::sync
 * @see app/Modules/Sales/Http/Controllers/OfflineSyncController.php:26
 * @route '/pos/sync'
 */
    const syncForm = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: sync.url(options),
        method: 'post',
    })

            /**
* @see \App\Modules\Sales\Http\Controllers\OfflineSyncController::sync
 * @see app/Modules/Sales/Http/Controllers/OfflineSyncController.php:26
 * @route '/pos/sync'
 */
        syncForm.post = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: sync.url(options),
            method: 'post',
        })
    
    sync.form = syncForm
/**
* @see \App\Modules\Sales\Http\Controllers\OfflineSyncController::index
 * @see app/Modules/Sales/Http/Controllers/OfflineSyncController.php:40
 * @route '/pos/offline-conflicts'
 */
export const index = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: index.url(options),
    method: 'get',
})

index.definition = {
    methods: ["get","head"],
    url: '/pos/offline-conflicts',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Modules\Sales\Http\Controllers\OfflineSyncController::index
 * @see app/Modules/Sales/Http/Controllers/OfflineSyncController.php:40
 * @route '/pos/offline-conflicts'
 */
index.url = (options?: RouteQueryOptions) => {
    return index.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Sales\Http\Controllers\OfflineSyncController::index
 * @see app/Modules/Sales/Http/Controllers/OfflineSyncController.php:40
 * @route '/pos/offline-conflicts'
 */
index.get = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: index.url(options),
    method: 'get',
})
/**
* @see \App\Modules\Sales\Http\Controllers\OfflineSyncController::index
 * @see app/Modules/Sales/Http/Controllers/OfflineSyncController.php:40
 * @route '/pos/offline-conflicts'
 */
index.head = (options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: index.url(options),
    method: 'head',
})

    /**
* @see \App\Modules\Sales\Http\Controllers\OfflineSyncController::index
 * @see app/Modules/Sales/Http/Controllers/OfflineSyncController.php:40
 * @route '/pos/offline-conflicts'
 */
    const indexForm = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: index.url(options),
        method: 'get',
    })

            /**
* @see \App\Modules\Sales\Http\Controllers\OfflineSyncController::index
 * @see app/Modules/Sales/Http/Controllers/OfflineSyncController.php:40
 * @route '/pos/offline-conflicts'
 */
        indexForm.get = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: index.url(options),
            method: 'get',
        })
            /**
* @see \App\Modules\Sales\Http\Controllers\OfflineSyncController::index
 * @see app/Modules/Sales/Http/Controllers/OfflineSyncController.php:40
 * @route '/pos/offline-conflicts'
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
* @see \App\Modules\Sales\Http\Controllers\OfflineSyncController::accept
 * @see app/Modules/Sales/Http/Controllers/OfflineSyncController.php:79
 * @route '/pos/offline-conflicts/{conflict}/accept'
 */
export const accept = (args: { conflict: string | { id: string } } | [conflict: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: accept.url(args, options),
    method: 'post',
})

accept.definition = {
    methods: ["post"],
    url: '/pos/offline-conflicts/{conflict}/accept',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Modules\Sales\Http\Controllers\OfflineSyncController::accept
 * @see app/Modules/Sales/Http/Controllers/OfflineSyncController.php:79
 * @route '/pos/offline-conflicts/{conflict}/accept'
 */
accept.url = (args: { conflict: string | { id: string } } | [conflict: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { conflict: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { conflict: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    conflict: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        conflict: typeof args.conflict === 'object'
                ? args.conflict.id
                : args.conflict,
                }

    return accept.definition.url
            .replace('{conflict}', parsedArgs.conflict.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Sales\Http\Controllers\OfflineSyncController::accept
 * @see app/Modules/Sales/Http/Controllers/OfflineSyncController.php:79
 * @route '/pos/offline-conflicts/{conflict}/accept'
 */
accept.post = (args: { conflict: string | { id: string } } | [conflict: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: accept.url(args, options),
    method: 'post',
})

    /**
* @see \App\Modules\Sales\Http\Controllers\OfflineSyncController::accept
 * @see app/Modules/Sales/Http/Controllers/OfflineSyncController.php:79
 * @route '/pos/offline-conflicts/{conflict}/accept'
 */
    const acceptForm = (args: { conflict: string | { id: string } } | [conflict: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: accept.url(args, options),
        method: 'post',
    })

            /**
* @see \App\Modules\Sales\Http\Controllers\OfflineSyncController::accept
 * @see app/Modules/Sales/Http/Controllers/OfflineSyncController.php:79
 * @route '/pos/offline-conflicts/{conflict}/accept'
 */
        acceptForm.post = (args: { conflict: string | { id: string } } | [conflict: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: accept.url(args, options),
            method: 'post',
        })
    
    accept.form = acceptForm
/**
* @see \App\Modules\Sales\Http\Controllers\OfflineSyncController::reject
 * @see app/Modules/Sales/Http/Controllers/OfflineSyncController.php:93
 * @route '/pos/offline-conflicts/{conflict}/reject'
 */
export const reject = (args: { conflict: string | { id: string } } | [conflict: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: reject.url(args, options),
    method: 'post',
})

reject.definition = {
    methods: ["post"],
    url: '/pos/offline-conflicts/{conflict}/reject',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Modules\Sales\Http\Controllers\OfflineSyncController::reject
 * @see app/Modules/Sales/Http/Controllers/OfflineSyncController.php:93
 * @route '/pos/offline-conflicts/{conflict}/reject'
 */
reject.url = (args: { conflict: string | { id: string } } | [conflict: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { conflict: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { conflict: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    conflict: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        conflict: typeof args.conflict === 'object'
                ? args.conflict.id
                : args.conflict,
                }

    return reject.definition.url
            .replace('{conflict}', parsedArgs.conflict.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Sales\Http\Controllers\OfflineSyncController::reject
 * @see app/Modules/Sales/Http/Controllers/OfflineSyncController.php:93
 * @route '/pos/offline-conflicts/{conflict}/reject'
 */
reject.post = (args: { conflict: string | { id: string } } | [conflict: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: reject.url(args, options),
    method: 'post',
})

    /**
* @see \App\Modules\Sales\Http\Controllers\OfflineSyncController::reject
 * @see app/Modules/Sales/Http/Controllers/OfflineSyncController.php:93
 * @route '/pos/offline-conflicts/{conflict}/reject'
 */
    const rejectForm = (args: { conflict: string | { id: string } } | [conflict: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: reject.url(args, options),
        method: 'post',
    })

            /**
* @see \App\Modules\Sales\Http\Controllers\OfflineSyncController::reject
 * @see app/Modules/Sales/Http/Controllers/OfflineSyncController.php:93
 * @route '/pos/offline-conflicts/{conflict}/reject'
 */
        rejectForm.post = (args: { conflict: string | { id: string } } | [conflict: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: reject.url(args, options),
            method: 'post',
        })
    
    reject.form = rejectForm
const OfflineSyncController = { sync, index, accept, reject }

export default OfflineSyncController
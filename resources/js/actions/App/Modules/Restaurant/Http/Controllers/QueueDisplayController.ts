import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition, applyUrlDefaults } from './../../../../../../wayfinder'
/**
* @see \App\Modules\Restaurant\Http\Controllers\QueueDisplayController::rotate
 * @see app/Modules/Restaurant/Http/Controllers/QueueDisplayController.php:60
 * @route '/restaurant/queue-display/rotate'
 */
export const rotate = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: rotate.url(options),
    method: 'post',
})

rotate.definition = {
    methods: ["post"],
    url: '/restaurant/queue-display/rotate',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Modules\Restaurant\Http\Controllers\QueueDisplayController::rotate
 * @see app/Modules/Restaurant/Http/Controllers/QueueDisplayController.php:60
 * @route '/restaurant/queue-display/rotate'
 */
rotate.url = (options?: RouteQueryOptions) => {
    return rotate.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Restaurant\Http\Controllers\QueueDisplayController::rotate
 * @see app/Modules/Restaurant/Http/Controllers/QueueDisplayController.php:60
 * @route '/restaurant/queue-display/rotate'
 */
rotate.post = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: rotate.url(options),
    method: 'post',
})

    /**
* @see \App\Modules\Restaurant\Http\Controllers\QueueDisplayController::rotate
 * @see app/Modules/Restaurant/Http/Controllers/QueueDisplayController.php:60
 * @route '/restaurant/queue-display/rotate'
 */
    const rotateForm = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: rotate.url(options),
        method: 'post',
    })

            /**
* @see \App\Modules\Restaurant\Http\Controllers\QueueDisplayController::rotate
 * @see app/Modules/Restaurant/Http/Controllers/QueueDisplayController.php:60
 * @route '/restaurant/queue-display/rotate'
 */
        rotateForm.post = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: rotate.url(options),
            method: 'post',
        })
    
    rotate.form = rotateForm
/**
* @see \App\Modules\Restaurant\Http\Controllers\QueueDisplayController::show
 * @see app/Modules/Restaurant/Http/Controllers/QueueDisplayController.php:29
 * @route '/queue/{token}'
 */
export const show = (args: { token: string | number } | [token: string | number ] | string | number, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: show.url(args, options),
    method: 'get',
})

show.definition = {
    methods: ["get","head"],
    url: '/queue/{token}',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Modules\Restaurant\Http\Controllers\QueueDisplayController::show
 * @see app/Modules/Restaurant/Http/Controllers/QueueDisplayController.php:29
 * @route '/queue/{token}'
 */
show.url = (args: { token: string | number } | [token: string | number ] | string | number, options?: RouteQueryOptions) => {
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

    return show.definition.url
            .replace('{token}', parsedArgs.token.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Restaurant\Http\Controllers\QueueDisplayController::show
 * @see app/Modules/Restaurant/Http/Controllers/QueueDisplayController.php:29
 * @route '/queue/{token}'
 */
show.get = (args: { token: string | number } | [token: string | number ] | string | number, options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: show.url(args, options),
    method: 'get',
})
/**
* @see \App\Modules\Restaurant\Http\Controllers\QueueDisplayController::show
 * @see app/Modules/Restaurant/Http/Controllers/QueueDisplayController.php:29
 * @route '/queue/{token}'
 */
show.head = (args: { token: string | number } | [token: string | number ] | string | number, options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: show.url(args, options),
    method: 'head',
})

    /**
* @see \App\Modules\Restaurant\Http\Controllers\QueueDisplayController::show
 * @see app/Modules/Restaurant/Http/Controllers/QueueDisplayController.php:29
 * @route '/queue/{token}'
 */
    const showForm = (args: { token: string | number } | [token: string | number ] | string | number, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: show.url(args, options),
        method: 'get',
    })

            /**
* @see \App\Modules\Restaurant\Http\Controllers\QueueDisplayController::show
 * @see app/Modules/Restaurant/Http/Controllers/QueueDisplayController.php:29
 * @route '/queue/{token}'
 */
        showForm.get = (args: { token: string | number } | [token: string | number ] | string | number, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: show.url(args, options),
            method: 'get',
        })
            /**
* @see \App\Modules\Restaurant\Http\Controllers\QueueDisplayController::show
 * @see app/Modules/Restaurant/Http/Controllers/QueueDisplayController.php:29
 * @route '/queue/{token}'
 */
        showForm.head = (args: { token: string | number } | [token: string | number ] | string | number, options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: show.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'HEAD',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'get',
        })
    
    show.form = showForm
const QueueDisplayController = { rotate, show }

export default QueueDisplayController
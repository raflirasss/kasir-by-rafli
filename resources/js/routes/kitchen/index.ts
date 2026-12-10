import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition, applyUrlDefaults } from './../../wayfinder'
/**
* @see \App\Modules\Restaurant\Http\Controllers\KitchenController::index
 * @see app/Modules/Restaurant/Http/Controllers/KitchenController.php:27
 * @route '/kitchen'
 */
export const index = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: index.url(options),
    method: 'get',
})

index.definition = {
    methods: ["get","head"],
    url: '/kitchen',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Modules\Restaurant\Http\Controllers\KitchenController::index
 * @see app/Modules/Restaurant/Http/Controllers/KitchenController.php:27
 * @route '/kitchen'
 */
index.url = (options?: RouteQueryOptions) => {
    return index.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Restaurant\Http\Controllers\KitchenController::index
 * @see app/Modules/Restaurant/Http/Controllers/KitchenController.php:27
 * @route '/kitchen'
 */
index.get = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: index.url(options),
    method: 'get',
})
/**
* @see \App\Modules\Restaurant\Http\Controllers\KitchenController::index
 * @see app/Modules/Restaurant/Http/Controllers/KitchenController.php:27
 * @route '/kitchen'
 */
index.head = (options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: index.url(options),
    method: 'head',
})

    /**
* @see \App\Modules\Restaurant\Http\Controllers\KitchenController::index
 * @see app/Modules/Restaurant/Http/Controllers/KitchenController.php:27
 * @route '/kitchen'
 */
    const indexForm = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: index.url(options),
        method: 'get',
    })

            /**
* @see \App\Modules\Restaurant\Http\Controllers\KitchenController::index
 * @see app/Modules/Restaurant/Http/Controllers/KitchenController.php:27
 * @route '/kitchen'
 */
        indexForm.get = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: index.url(options),
            method: 'get',
        })
            /**
* @see \App\Modules\Restaurant\Http\Controllers\KitchenController::index
 * @see app/Modules/Restaurant/Http/Controllers/KitchenController.php:27
 * @route '/kitchen'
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
* @see \App\Modules\Restaurant\Http\Controllers\KitchenController::advance
 * @see app/Modules/Restaurant/Http/Controllers/KitchenController.php:71
 * @route '/kitchen/tickets/{ticket}/advance'
 */
export const advance = (args: { ticket: string | { id: string } } | [ticket: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: advance.url(args, options),
    method: 'post',
})

advance.definition = {
    methods: ["post"],
    url: '/kitchen/tickets/{ticket}/advance',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Modules\Restaurant\Http\Controllers\KitchenController::advance
 * @see app/Modules/Restaurant/Http/Controllers/KitchenController.php:71
 * @route '/kitchen/tickets/{ticket}/advance'
 */
advance.url = (args: { ticket: string | { id: string } } | [ticket: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { ticket: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { ticket: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    ticket: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        ticket: typeof args.ticket === 'object'
                ? args.ticket.id
                : args.ticket,
                }

    return advance.definition.url
            .replace('{ticket}', parsedArgs.ticket.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Restaurant\Http\Controllers\KitchenController::advance
 * @see app/Modules/Restaurant/Http/Controllers/KitchenController.php:71
 * @route '/kitchen/tickets/{ticket}/advance'
 */
advance.post = (args: { ticket: string | { id: string } } | [ticket: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: advance.url(args, options),
    method: 'post',
})

    /**
* @see \App\Modules\Restaurant\Http\Controllers\KitchenController::advance
 * @see app/Modules/Restaurant/Http/Controllers/KitchenController.php:71
 * @route '/kitchen/tickets/{ticket}/advance'
 */
    const advanceForm = (args: { ticket: string | { id: string } } | [ticket: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: advance.url(args, options),
        method: 'post',
    })

            /**
* @see \App\Modules\Restaurant\Http\Controllers\KitchenController::advance
 * @see app/Modules/Restaurant/Http/Controllers/KitchenController.php:71
 * @route '/kitchen/tickets/{ticket}/advance'
 */
        advanceForm.post = (args: { ticket: string | { id: string } } | [ticket: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: advance.url(args, options),
            method: 'post',
        })
    
    advance.form = advanceForm
const kitchen = {
    index: Object.assign(index, index),
advance: Object.assign(advance, advance),
}

export default kitchen
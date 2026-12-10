import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition } from './../../wayfinder'
import members from './members'
import invitations from './invitations'
/**
* @see \App\Modules\Team\Http\Controllers\TeamController::index
 * @see app/Modules/Team/Http/Controllers/TeamController.php:23
 * @route '/team'
 */
export const index = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: index.url(options),
    method: 'get',
})

index.definition = {
    methods: ["get","head"],
    url: '/team',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Modules\Team\Http\Controllers\TeamController::index
 * @see app/Modules/Team/Http/Controllers/TeamController.php:23
 * @route '/team'
 */
index.url = (options?: RouteQueryOptions) => {
    return index.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Team\Http\Controllers\TeamController::index
 * @see app/Modules/Team/Http/Controllers/TeamController.php:23
 * @route '/team'
 */
index.get = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: index.url(options),
    method: 'get',
})
/**
* @see \App\Modules\Team\Http\Controllers\TeamController::index
 * @see app/Modules/Team/Http/Controllers/TeamController.php:23
 * @route '/team'
 */
index.head = (options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: index.url(options),
    method: 'head',
})

    /**
* @see \App\Modules\Team\Http\Controllers\TeamController::index
 * @see app/Modules/Team/Http/Controllers/TeamController.php:23
 * @route '/team'
 */
    const indexForm = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: index.url(options),
        method: 'get',
    })

            /**
* @see \App\Modules\Team\Http\Controllers\TeamController::index
 * @see app/Modules/Team/Http/Controllers/TeamController.php:23
 * @route '/team'
 */
        indexForm.get = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: index.url(options),
            method: 'get',
        })
            /**
* @see \App\Modules\Team\Http\Controllers\TeamController::index
 * @see app/Modules/Team/Http/Controllers/TeamController.php:23
 * @route '/team'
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
const team = {
    index: Object.assign(index, index),
members: Object.assign(members, members),
invitations: Object.assign(invitations, invitations),
}

export default team
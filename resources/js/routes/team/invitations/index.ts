import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition, applyUrlDefaults } from './../../../wayfinder'
/**
* @see \App\Modules\Team\Http\Controllers\InvitationController::store
 * @see app/Modules/Team/Http/Controllers/InvitationController.php:16
 * @route '/team/invitations'
 */
export const store = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(options),
    method: 'post',
})

store.definition = {
    methods: ["post"],
    url: '/team/invitations',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Modules\Team\Http\Controllers\InvitationController::store
 * @see app/Modules/Team/Http/Controllers/InvitationController.php:16
 * @route '/team/invitations'
 */
store.url = (options?: RouteQueryOptions) => {
    return store.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Team\Http\Controllers\InvitationController::store
 * @see app/Modules/Team/Http/Controllers/InvitationController.php:16
 * @route '/team/invitations'
 */
store.post = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: store.url(options),
    method: 'post',
})

    /**
* @see \App\Modules\Team\Http\Controllers\InvitationController::store
 * @see app/Modules/Team/Http/Controllers/InvitationController.php:16
 * @route '/team/invitations'
 */
    const storeForm = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: store.url(options),
        method: 'post',
    })

            /**
* @see \App\Modules\Team\Http\Controllers\InvitationController::store
 * @see app/Modules/Team/Http/Controllers/InvitationController.php:16
 * @route '/team/invitations'
 */
        storeForm.post = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: store.url(options),
            method: 'post',
        })
    
    store.form = storeForm
/**
* @see \App\Modules\Team\Http\Controllers\InvitationController::destroy
 * @see app/Modules/Team/Http/Controllers/InvitationController.php:32
 * @route '/team/invitations/{invitation}'
 */
export const destroy = (args: { invitation: string | { id: string } } | [invitation: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: destroy.url(args, options),
    method: 'delete',
})

destroy.definition = {
    methods: ["delete"],
    url: '/team/invitations/{invitation}',
} satisfies RouteDefinition<["delete"]>

/**
* @see \App\Modules\Team\Http\Controllers\InvitationController::destroy
 * @see app/Modules/Team/Http/Controllers/InvitationController.php:32
 * @route '/team/invitations/{invitation}'
 */
destroy.url = (args: { invitation: string | { id: string } } | [invitation: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { invitation: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { invitation: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    invitation: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        invitation: typeof args.invitation === 'object'
                ? args.invitation.id
                : args.invitation,
                }

    return destroy.definition.url
            .replace('{invitation}', parsedArgs.invitation.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Team\Http\Controllers\InvitationController::destroy
 * @see app/Modules/Team/Http/Controllers/InvitationController.php:32
 * @route '/team/invitations/{invitation}'
 */
destroy.delete = (args: { invitation: string | { id: string } } | [invitation: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: destroy.url(args, options),
    method: 'delete',
})

    /**
* @see \App\Modules\Team\Http\Controllers\InvitationController::destroy
 * @see app/Modules/Team/Http/Controllers/InvitationController.php:32
 * @route '/team/invitations/{invitation}'
 */
    const destroyForm = (args: { invitation: string | { id: string } } | [invitation: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: destroy.url(args, {
                    [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                        _method: 'DELETE',
                        ...(options?.query ?? options?.mergeQuery ?? {}),
                    }
                }),
        method: 'post',
    })

            /**
* @see \App\Modules\Team\Http\Controllers\InvitationController::destroy
 * @see app/Modules/Team/Http/Controllers/InvitationController.php:32
 * @route '/team/invitations/{invitation}'
 */
        destroyForm.delete = (args: { invitation: string | { id: string } } | [invitation: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: destroy.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'DELETE',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'post',
        })
    
    destroy.form = destroyForm
const invitations = {
    store: Object.assign(store, store),
destroy: Object.assign(destroy, destroy),
}

export default invitations
import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition, applyUrlDefaults } from './../../../../../../wayfinder'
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
/**
* @see \App\Modules\Team\Http\Controllers\TeamController::update
 * @see app/Modules/Team/Http/Controllers/TeamController.php:93
 * @route '/team/members/{member}'
 */
export const update = (args: { member: string | { id: string } } | [member: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'patch'> => ({
    url: update.url(args, options),
    method: 'patch',
})

update.definition = {
    methods: ["patch"],
    url: '/team/members/{member}',
} satisfies RouteDefinition<["patch"]>

/**
* @see \App\Modules\Team\Http\Controllers\TeamController::update
 * @see app/Modules/Team/Http/Controllers/TeamController.php:93
 * @route '/team/members/{member}'
 */
update.url = (args: { member: string | { id: string } } | [member: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { member: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { member: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    member: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        member: typeof args.member === 'object'
                ? args.member.id
                : args.member,
                }

    return update.definition.url
            .replace('{member}', parsedArgs.member.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Team\Http\Controllers\TeamController::update
 * @see app/Modules/Team/Http/Controllers/TeamController.php:93
 * @route '/team/members/{member}'
 */
update.patch = (args: { member: string | { id: string } } | [member: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'patch'> => ({
    url: update.url(args, options),
    method: 'patch',
})

    /**
* @see \App\Modules\Team\Http\Controllers\TeamController::update
 * @see app/Modules/Team/Http/Controllers/TeamController.php:93
 * @route '/team/members/{member}'
 */
    const updateForm = (args: { member: string | { id: string } } | [member: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: update.url(args, {
                    [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                        _method: 'PATCH',
                        ...(options?.query ?? options?.mergeQuery ?? {}),
                    }
                }),
        method: 'post',
    })

            /**
* @see \App\Modules\Team\Http\Controllers\TeamController::update
 * @see app/Modules/Team/Http/Controllers/TeamController.php:93
 * @route '/team/members/{member}'
 */
        updateForm.patch = (args: { member: string | { id: string } } | [member: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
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
* @see \App\Modules\Team\Http\Controllers\TeamController::destroy
 * @see app/Modules/Team/Http/Controllers/TeamController.php:102
 * @route '/team/members/{member}'
 */
export const destroy = (args: { member: string | { id: string } } | [member: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: destroy.url(args, options),
    method: 'delete',
})

destroy.definition = {
    methods: ["delete"],
    url: '/team/members/{member}',
} satisfies RouteDefinition<["delete"]>

/**
* @see \App\Modules\Team\Http\Controllers\TeamController::destroy
 * @see app/Modules/Team/Http/Controllers/TeamController.php:102
 * @route '/team/members/{member}'
 */
destroy.url = (args: { member: string | { id: string } } | [member: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions) => {
    if (typeof args === 'string' || typeof args === 'number') {
        args = { member: args }
    }

            if (typeof args === 'object' && !Array.isArray(args) && 'id' in args) {
            args = { member: args.id }
        }
    
    if (Array.isArray(args)) {
        args = {
                    member: args[0],
                }
    }

    args = applyUrlDefaults(args)

    const parsedArgs = {
                        member: typeof args.member === 'object'
                ? args.member.id
                : args.member,
                }

    return destroy.definition.url
            .replace('{member}', parsedArgs.member.toString())
            .replace(/\/+$/, '') + queryParams(options)
}

/**
* @see \App\Modules\Team\Http\Controllers\TeamController::destroy
 * @see app/Modules/Team/Http/Controllers/TeamController.php:102
 * @route '/team/members/{member}'
 */
destroy.delete = (args: { member: string | { id: string } } | [member: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteDefinition<'delete'> => ({
    url: destroy.url(args, options),
    method: 'delete',
})

    /**
* @see \App\Modules\Team\Http\Controllers\TeamController::destroy
 * @see app/Modules/Team/Http/Controllers/TeamController.php:102
 * @route '/team/members/{member}'
 */
    const destroyForm = (args: { member: string | { id: string } } | [member: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: destroy.url(args, {
                    [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                        _method: 'DELETE',
                        ...(options?.query ?? options?.mergeQuery ?? {}),
                    }
                }),
        method: 'post',
    })

            /**
* @see \App\Modules\Team\Http\Controllers\TeamController::destroy
 * @see app/Modules/Team/Http/Controllers/TeamController.php:102
 * @route '/team/members/{member}'
 */
        destroyForm.delete = (args: { member: string | { id: string } } | [member: string | { id: string } ] | string | { id: string }, options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: destroy.url(args, {
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'DELETE',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'post',
        })
    
    destroy.form = destroyForm
const TeamController = { index, update, destroy }

export default TeamController
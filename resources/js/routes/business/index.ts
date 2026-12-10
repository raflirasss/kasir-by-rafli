import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition } from './../../wayfinder'
/**
* @see \App\Modules\Tenancy\Http\Controllers\BusinessSettingsController::edit
 * @see app/Modules/Tenancy/Http/Controllers/BusinessSettingsController.php:17
 * @route '/settings/business'
 */
export const edit = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: edit.url(options),
    method: 'get',
})

edit.definition = {
    methods: ["get","head"],
    url: '/settings/business',
} satisfies RouteDefinition<["get","head"]>

/**
* @see \App\Modules\Tenancy\Http\Controllers\BusinessSettingsController::edit
 * @see app/Modules/Tenancy/Http/Controllers/BusinessSettingsController.php:17
 * @route '/settings/business'
 */
edit.url = (options?: RouteQueryOptions) => {
    return edit.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Tenancy\Http\Controllers\BusinessSettingsController::edit
 * @see app/Modules/Tenancy/Http/Controllers/BusinessSettingsController.php:17
 * @route '/settings/business'
 */
edit.get = (options?: RouteQueryOptions): RouteDefinition<'get'> => ({
    url: edit.url(options),
    method: 'get',
})
/**
* @see \App\Modules\Tenancy\Http\Controllers\BusinessSettingsController::edit
 * @see app/Modules/Tenancy/Http/Controllers/BusinessSettingsController.php:17
 * @route '/settings/business'
 */
edit.head = (options?: RouteQueryOptions): RouteDefinition<'head'> => ({
    url: edit.url(options),
    method: 'head',
})

    /**
* @see \App\Modules\Tenancy\Http\Controllers\BusinessSettingsController::edit
 * @see app/Modules/Tenancy/Http/Controllers/BusinessSettingsController.php:17
 * @route '/settings/business'
 */
    const editForm = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
        action: edit.url(options),
        method: 'get',
    })

            /**
* @see \App\Modules\Tenancy\Http\Controllers\BusinessSettingsController::edit
 * @see app/Modules/Tenancy/Http/Controllers/BusinessSettingsController.php:17
 * @route '/settings/business'
 */
        editForm.get = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: edit.url(options),
            method: 'get',
        })
            /**
* @see \App\Modules\Tenancy\Http\Controllers\BusinessSettingsController::edit
 * @see app/Modules/Tenancy/Http/Controllers/BusinessSettingsController.php:17
 * @route '/settings/business'
 */
        editForm.head = (options?: RouteQueryOptions): RouteFormDefinition<'get'> => ({
            action: edit.url({
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'HEAD',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'get',
        })
    
    edit.form = editForm
/**
* @see \App\Modules\Tenancy\Http\Controllers\BusinessSettingsController::update
 * @see app/Modules/Tenancy/Http/Controllers/BusinessSettingsController.php:39
 * @route '/settings/business'
 */
export const update = (options?: RouteQueryOptions): RouteDefinition<'patch'> => ({
    url: update.url(options),
    method: 'patch',
})

update.definition = {
    methods: ["patch"],
    url: '/settings/business',
} satisfies RouteDefinition<["patch"]>

/**
* @see \App\Modules\Tenancy\Http\Controllers\BusinessSettingsController::update
 * @see app/Modules/Tenancy/Http/Controllers/BusinessSettingsController.php:39
 * @route '/settings/business'
 */
update.url = (options?: RouteQueryOptions) => {
    return update.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Tenancy\Http\Controllers\BusinessSettingsController::update
 * @see app/Modules/Tenancy/Http/Controllers/BusinessSettingsController.php:39
 * @route '/settings/business'
 */
update.patch = (options?: RouteQueryOptions): RouteDefinition<'patch'> => ({
    url: update.url(options),
    method: 'patch',
})

    /**
* @see \App\Modules\Tenancy\Http\Controllers\BusinessSettingsController::update
 * @see app/Modules/Tenancy/Http/Controllers/BusinessSettingsController.php:39
 * @route '/settings/business'
 */
    const updateForm = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: update.url({
                    [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                        _method: 'PATCH',
                        ...(options?.query ?? options?.mergeQuery ?? {}),
                    }
                }),
        method: 'post',
    })

            /**
* @see \App\Modules\Tenancy\Http\Controllers\BusinessSettingsController::update
 * @see app/Modules/Tenancy/Http/Controllers/BusinessSettingsController.php:39
 * @route '/settings/business'
 */
        updateForm.patch = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: update.url({
                        [options?.mergeQuery ? 'mergeQuery' : 'query']: {
                            _method: 'PATCH',
                            ...(options?.query ?? options?.mergeQuery ?? {}),
                        }
                    }),
            method: 'post',
        })
    
    update.form = updateForm
const business = {
    edit: Object.assign(edit, edit),
update: Object.assign(update, update),
}

export default business
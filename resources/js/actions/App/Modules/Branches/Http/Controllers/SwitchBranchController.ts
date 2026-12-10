import { queryParams, type RouteQueryOptions, type RouteDefinition, type RouteFormDefinition } from './../../../../../../wayfinder'
/**
* @see \App\Modules\Branches\Http\Controllers\SwitchBranchController::__invoke
 * @see app/Modules/Branches/Http/Controllers/SwitchBranchController.php:13
 * @route '/branches/switch'
 */
const SwitchBranchController = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: SwitchBranchController.url(options),
    method: 'post',
})

SwitchBranchController.definition = {
    methods: ["post"],
    url: '/branches/switch',
} satisfies RouteDefinition<["post"]>

/**
* @see \App\Modules\Branches\Http\Controllers\SwitchBranchController::__invoke
 * @see app/Modules/Branches/Http/Controllers/SwitchBranchController.php:13
 * @route '/branches/switch'
 */
SwitchBranchController.url = (options?: RouteQueryOptions) => {
    return SwitchBranchController.definition.url + queryParams(options)
}

/**
* @see \App\Modules\Branches\Http\Controllers\SwitchBranchController::__invoke
 * @see app/Modules/Branches/Http/Controllers/SwitchBranchController.php:13
 * @route '/branches/switch'
 */
SwitchBranchController.post = (options?: RouteQueryOptions): RouteDefinition<'post'> => ({
    url: SwitchBranchController.url(options),
    method: 'post',
})

    /**
* @see \App\Modules\Branches\Http\Controllers\SwitchBranchController::__invoke
 * @see app/Modules/Branches/Http/Controllers/SwitchBranchController.php:13
 * @route '/branches/switch'
 */
    const SwitchBranchControllerForm = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
        action: SwitchBranchController.url(options),
        method: 'post',
    })

            /**
* @see \App\Modules\Branches\Http\Controllers\SwitchBranchController::__invoke
 * @see app/Modules/Branches/Http/Controllers/SwitchBranchController.php:13
 * @route '/branches/switch'
 */
        SwitchBranchControllerForm.post = (options?: RouteQueryOptions): RouteFormDefinition<'post'> => ({
            action: SwitchBranchController.url(options),
            method: 'post',
        })
    
    SwitchBranchController.form = SwitchBranchControllerForm
export default SwitchBranchController
import TeamController from './TeamController'
import InvitationController from './InvitationController'
import AcceptInvitationController from './AcceptInvitationController'
const Controllers = {
    TeamController: Object.assign(TeamController, TeamController),
InvitationController: Object.assign(InvitationController, InvitationController),
AcceptInvitationController: Object.assign(AcceptInvitationController, AcceptInvitationController),
}

export default Controllers
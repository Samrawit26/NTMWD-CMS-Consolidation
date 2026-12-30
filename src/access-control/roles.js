'use strict';

// The CMS's roles and the actions each may perform. No real identity
// provider exists yet, so this is the walking-skeleton source of truth for
// who may do what (REQ-002).
const ACTIONS = {
  VIEW_CONTENT: 'view_content',
  EDIT_CONTENT: 'edit_content',
  REMOTE_MANAGE: 'remote_manage',
  MANAGE_PRIVACY: 'manage_privacy',
  ACCESS_PORTAL: 'access_portal',
  // STORY-009 (REQ-011): managing uptime monitoring and security incidents
  // for the hosted CMS -- the System Administrator role already named in
  // plan.derived.roles maps onto the existing admin role below, so no new
  // role is added, only this one new action on it.
  MANAGE_HOSTING: 'manage_hosting',
};

const ROLE_PERMISSIONS = {
  admin: [ACTIONS.VIEW_CONTENT, ACTIONS.EDIT_CONTENT, ACTIONS.REMOTE_MANAGE, ACTIONS.MANAGE_PRIVACY, ACTIONS.ACCESS_PORTAL, ACTIONS.MANAGE_HOSTING],
  content_manager: [ACTIONS.VIEW_CONTENT, ACTIONS.EDIT_CONTENT],
  viewer: [ACTIONS.VIEW_CONTENT],
  // STORY-007 (REQ-008): the Privacy Officer role named in plan.derived.roles,
  // now wired into the same access-control table every other role uses
  // rather than a parallel permission check.
  privacy_officer: [ACTIONS.VIEW_CONTENT, ACTIONS.MANAGE_PRIVACY],
  // STORY-008 (REQ-010): NTMWD staff using the internal communications
  // portal -- the "authorized employees" the acceptance criteria name.
  employee: [ACTIONS.ACCESS_PORTAL],
};

module.exports = { ACTIONS, ROLE_PERMISSIONS };

'use strict';

// The CMS's roles and the actions each may perform. No real identity
// provider exists yet, so this is the walking-skeleton source of truth for
// who may do what (REQ-002).
const ACTIONS = {
  VIEW_CONTENT: 'view_content',
  EDIT_CONTENT: 'edit_content',
  REMOTE_MANAGE: 'remote_manage',
};

const ROLE_PERMISSIONS = {
  admin: [ACTIONS.VIEW_CONTENT, ACTIONS.EDIT_CONTENT, ACTIONS.REMOTE_MANAGE],
  content_manager: [ACTIONS.VIEW_CONTENT, ACTIONS.EDIT_CONTENT],
  viewer: [ACTIONS.VIEW_CONTENT],
};

module.exports = { ACTIONS, ROLE_PERMISSIONS };

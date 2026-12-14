export interface SessionUser {
  id: string;
  name: string;
  email: string;
}

export interface SidebarProject {
  id: string;
  slug: string;
  name: string;
  shortDescription: string;
  stage: string;
  industry: string;
  visibility: string;
  updatedAt: Date;
  organizationId: string;
}

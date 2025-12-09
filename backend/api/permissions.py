from rest_framework import permissions
from .models import Contributor

class IsProjectOwnerOrContributor(permissions.BasePermission):
    """
    Custom permission to allow authors/owners full access, 
    but contributors can only Read and Update (no Delete).
    """

    def has_object_permission(self, request, view, obj):
        # 1. Determine the Project
        if hasattr(obj, 'project'):
            # It's a Task linked to a project
            project = obj.project
        else:
            # It's the Project itself
            project = obj

        # 2. Check if user is the Author/Owner
        # Tries 'author', then 'owner' to be safe
        project_author = getattr(project, 'author', getattr(project, 'owner', None))
        is_author = request.user == project_author

        # 3. Check if user is a Contributor (Using the Contributor model directly)
        # This is safer than relying on M2M relation names
        is_contributor = Contributor.objects.filter(project=project, user=request.user).exists()

        # --- PERMISSION LOGIC ---

        # Allow Read Access (GET, HEAD, OPTIONS)
        if request.method in permissions.SAFE_METHODS:
            return is_author or is_contributor

        # Allow Update (PUT, PATCH) - Contributors CAN update status/priority
        if request.method in ['PUT', 'PATCH']:
            return is_author or is_contributor

        # Allow Delete (DELETE) - ONLY the Author/Owner
        if request.method == 'DELETE':
            return is_author

        return False
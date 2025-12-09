from django.contrib.auth.models import User
from rest_framework import serializers
from .models import Project, Task, Contributor, Comment, Notification

class UserSerializer(serializers.ModelSerializer):
    email = serializers.EmailField(required=True)

    class Meta:
        model = User
        fields = ["id", "username", "password", "email"]
        extra_kwargs = {"password": {"write_only": True}}

    def create(self, validated_data):
        # Save user with email
        user = User.objects.create_user(
            username=validated_data['username'],
            password=validated_data['password'],
            email=validated_data['email']
        )
        return user
    
class RecursiveField(serializers.Serializer):
    def to_representation(self, value):
        serializer = self.parent.parent.__class__(value, context=self.context)
        return serializer.data
    
class CommentSerializer(serializers.ModelSerializer):
    author = UserSerializer(read_only=True)
    created_at = serializers.DateTimeField(format="%Y-%m-%d %H:%M", read_only=True)

    class Meta:
        model = Comment
        fields = ['id', 'task', 'author', 'text', 'created_at']
        read_only_fields = ['id', 'created_at', 'author', 'task']
    
class TaskSerializer(serializers.ModelSerializer):
    # Relationships
    assigned_to = UserSerializer(read_only=True)
    assigned_to_username = serializers.SlugRelatedField(
        queryset=User.objects.all(), source='assigned_to', slug_field='username',
        required=False, write_only=True, allow_null=True
    )
    comments = CommentSerializer(many=True, read_only=True)
    
    parent_id = serializers.PrimaryKeyRelatedField(
        queryset=Task.objects.all(), source='parent', required=False, write_only=True, allow_null=True
    )
    parent = serializers.PrimaryKeyRelatedField(read_only=True)
    
    subtasks = serializers.SerializerMethodField()

    dependencies = serializers.PrimaryKeyRelatedField(
        many=True, queryset=Task.objects.all(), required=False
    )

    class Meta:
        model = Task
        fields = [
            'id', 'project', 'title', 'description', 'status', 'priority', 'due_date',
            'assigned_to', 'assigned_to_username',
            'parent_id', 'parent', 'subtasks', 'dependencies', 'comments',
            'created_at', 'author'
        ]
        read_only_fields = ['id', 'created_at', 'author', 'project']

    def get_subtasks(self, obj):
        if hasattr(obj, 'subtasks'):
            return TaskSerializer(obj.subtasks.all(), many=True).data
        return []
    
class ContributorSerializer(serializers.ModelSerializer):
    user_username = serializers.SlugRelatedField(
        queryset=User.objects.all(), 
        source='user',
        slug_field='username',
        write_only=True 
    )
    user = UserSerializer(read_only=True)

    class Meta:
        model = Contributor 
        fields = ['id', 'user', 'user_username', 'project', 'role', 'joined_at']
        read_only_fields = ['id', 'project', 'joined_at']

class ProjectSerializer(serializers.ModelSerializer):
    contributors = ContributorSerializer(source='contributors_project', many=True, read_only=True)
    tasks = TaskSerializer(source='project_task', many=True, read_only=True)
    is_author = serializers.SerializerMethodField()
    
    user_role = serializers.SerializerMethodField()

    class Meta:
        model = Project
        fields = ['id', 'title', 'description', 'contributors', 'tasks', 'created_at', 'author', 'is_author', 'user_role']
        read_only_fields = ['id', 'created_at', 'author']

    def get_is_author(self, obj):
        request = self.context.get('request', None)
        if request:
            return obj.author == request.user
        return False

    # NEW: Logic to determine the role for the specific user making the request
    def get_user_role(self, obj):
        request = self.context.get('request', None)
        if not request or not request.user.is_authenticated:
            return None
            
        user = request.user
        
        # 1. Check if Owner
        if obj.author == user:
            return 'owner'
            
        # 2. Check Contributor Role
        try:
            # Use the correct related_name 'contributors_project' from your model
            contributor = obj.contributors_project.get(user=user)
            return contributor.role
        except Contributor.DoesNotExist:
            return None

    def create(self, validated_data):
        request = self.context.get('request', None)

        if request and request.user.is_authenticated:
            validated_data['author'] = request.user

        project = Project.objects.create(**validated_data)

        if request and request.user.is_authenticated:
            Contributor.objects.create(project=project, user=request.user, role='owner')
            if hasattr(project, 'contributor'):
                project.contributor.add(request.user)  

        return project

class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification # Ensure Notification is imported
        fields = ['id', 'recipient', 'title', 'message', 'is_read', 'created_at']

class ChangePasswordSerializer(serializers.Serializer):
    old_password = serializers.CharField(required=True)
    new_password = serializers.CharField(required=True)

    def validate_old_password(self, value):
        user = self.context['request'].user
        if not user.check_password(value):
            raise serializers.ValidationError("Old password is not correct.")
        return value

class UpdateProfileSerializer(serializers.ModelSerializer):
    email = serializers.EmailField(required=True)
    
    class Meta:
        model = User
        fields = ['username', 'email']
        extra_kwargs = {
            'username': {'required': False}, 
            'email': {'required': True}
        }
    
    def validate_email(self, value):
        user = self.context['request'].user
        if User.objects.exclude(pk=user.pk).filter(email=value).exists():
            raise serializers.ValidationError("This email is already in use.")
        return value
from django.db import models
from django.contrib.auth.models import User 

# Create your models here.
class Project(models.Model):
    title = models.CharField(max_length=256)
    description = models.TextField()
    contributor = models.ManyToManyField(User, related_name = 'project_contributor')
    created_at = models.DateTimeField(auto_now_add=True)
    author = models.ForeignKey(User, on_delete=models.CASCADE, related_name='project_author')
    channel = models.OneToOneField('chat.Channel', on_delete=models.SET_NULL, null=True, blank=True, related_name='project_linked')

    def __str__(self):
        return self.title

class Task(models.Model):
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name = 'project_task')
    title = models.CharField(max_length=150)
    description = models.TextField()
    assigned_to = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='contributor_task')
    status = models.CharField(max_length=50, default = 'pending')
    due_date = models.DateField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    author = models.ForeignKey(User, on_delete=models.CASCADE, related_name = 'author_task')

    PRIORITY_CHOICES = [
        ('low', 'Low'),
        ('normal', 'Normal'),
        ('medium', 'Medium'),
        ('high', 'High'),
        ('urgent', 'Urgent'),
    ]
    priority = models.CharField(max_length=20, choices=PRIORITY_CHOICES, default='normal')

    parent = models.ForeignKey(
        'self', on_delete=models.CASCADE, null=True, blank=True, related_name = 'subtasks'
    )

    dependencies = models.ManyToManyField(
        'self', symmetrical=False, related_name='dependents', blank=True
    )

    def __str__(self):
        return self.title 
    
    class Meta: 
        ordering = ['id']
    
class Contributor(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name='contributors_project')
    role = models.CharField(max_length=100, default='contributor_role')
    joined_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.user.name 
    
class Comment(models.Model):
    task = models.ForeignKey(Task, on_delete=models.CASCADE, related_name='comments')
    author = models.ForeignKey(User, on_delete=models.CASCADE, related_name='comments')
    text = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['created_at'] 

    def __str__(self):
        return f'Comment by {self.author.username} on {self.task.title}'

class Notification(models.Model):
    recipient = models.ForeignKey(User, on_delete=models.CASCADE, related_name='notifications')
    sender = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    title = models.CharField(max_length=255)
    message = models.TextField()
    link = models.CharField(max_length=255, blank=True, null=True) # Link để bấm vào nhảy tới task/project
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    notification_type = models.CharField(max_length=50, default='info') # 'comment', 'task_assigned', 'project_added'

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"Noti for {self.recipient}: {self.title}"

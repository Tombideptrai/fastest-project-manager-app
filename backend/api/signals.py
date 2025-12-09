from django.db.models.signals import post_save, post_delete
from django.dispatch import receiver
from django.contrib.auth.models import User
from .models import Project, Contributor, Comment, Task, Notification 
from chat.models import Channel
from channels.layers import get_channel_layer
from asgiref.sync import async_to_sync

def send_socket_notification(user, notification_instance):
    channel_layer = get_channel_layer()
    group_name = f"notification_user_{user.id}"
    
    data = {
        "id": notification_instance.id,
        "title": notification_instance.title,
        "message": notification_instance.message,
        "created_at": str(notification_instance.created_at),
        "is_read": False,
        "link": notification_instance.link
    }

    async_to_sync(channel_layer.group_send)(
        group_name,
        {
            "type": "send_notification",
            "data": data
        }
    )

@receiver(post_save, sender=Project)
def create_project_channel(sender, instance, created, **kwargs):
    if created:
        new_channel = Channel.objects.create(
            name=f"Project: {instance.title}",
            description=f"Official chat for project: {instance.title}",
            author=instance.author
        )
        new_channel.members.add(instance.author)
        instance.channel = new_channel
        instance.save()

@receiver(post_save, sender=Contributor)
def add_contributor_actions(sender, instance, created, **kwargs):
    if created:
        project = instance.project
        user = instance.user
        
        if project.channel:
            project.channel.members.add(user)

        noti = Notification.objects.create(
            recipient=user,
            sender=project.author,
            title="Project Invitation",
            message=f"You have been added to project: {project.title}",
            notification_type="project_added",
            link=f"/project/{project.id}" # Ví dụ link
        )
        send_socket_notification(user, noti)

@receiver(post_save, sender=Task)
def notify_task_assignment(sender, instance, created, **kwargs):
    if instance.assigned_to and instance.assigned_to != instance.author:

        noti = Notification.objects.create(
            recipient=instance.assigned_to,
            sender=instance.author,
            title="Task Assigned",
            message=f"You were assigned to task: {instance.title}",
            notification_type="task_assigned",
            link=f"/project/{instance.project.id}" 
        )
        send_socket_notification(instance.assigned_to, noti)

@receiver(post_save, sender=Comment)
def send_comment_notification(sender, instance, created, **kwargs):
    if created:
        task = instance.task
        project = task.project
        author = instance.author
        
        recipients = set()
        recipients.add(project.author)
        for contributor in project.contributor.all():
            recipients.add(contributor)
        if task.assigned_to:
            recipients.add(task.assigned_to)
            
        if author in recipients:
            recipients.remove(author)

        for user in recipients:
            noti = Notification.objects.create(
                recipient=user,
                sender=author,
                title=f"New Comment on {task.title}",
                message=f"{author.username}: {instance.text[:50]}...",
                notification_type="comment",
                link=f"/project/{project.id}"
            )
            send_socket_notification(user, noti)

def update_parent_status(parent_task):
    if not parent_task:
        return

    siblings = parent_task.subtasks.all()
    
    if not siblings.exists():
        return

    are_all_complete = not siblings.exclude(status='completed').exists()

    if are_all_complete:
        # Update to completed if not already
        if parent_task.status != 'completed':
            parent_task.status = 'completed'
            parent_task.save()
    else:
        if parent_task.status == 'completed':
            parent_task.status = 'in progress'
            parent_task.save()

@receiver(post_save, sender=Task)
def on_task_save(sender, instance, created, **kwargs):
    if instance.parent:
        update_parent_status(instance.parent)

@receiver(post_delete, sender=Task)
def on_task_delete(sender, instance, **kwargs):
    if instance.parent:
        update_parent_status(instance.parent)
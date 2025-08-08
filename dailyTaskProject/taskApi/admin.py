from django.contrib import admin
from .models import *

# Register your models here.
admin.site.register(User)
admin.site.register(Status)
admin.site.register(Priority)
admin.site.register(Task)
admin.site.register(Category)
admin.site.register(Note)
admin.site.register(UserDevice)
admin.site.register(Reminder)
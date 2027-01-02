SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO
CREATE TABLE [dbo].[ManagementSpec] (
    [Management] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [Process] smallint NOT NULL,
    [Spec] smallint NOT NULL,
    [Value] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [Min] numeric(10,3) NOT NULL,
    [Max] numeric(10,3) NOT NULL,
    [EventTime] datetime NOT NULL,
    [EventUser] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    CONSTRAINT [PK_ManagementSpec] PRIMARY KEY CLUSTERED ([Management] ASC, [Process] ASC, [Spec] ASC)
);
GO

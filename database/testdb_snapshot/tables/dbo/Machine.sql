SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO
CREATE TABLE [dbo].[Machine] (
    [Machine] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [Name] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [Factory] smallint NOT NULL,
    [Line] smallint NOT NULL,
    [Process] smallint NOT NULL,
    [CycleType] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [Cycle] smallint NOT NULL,
    [StopID] int NOT NULL,
    [Status] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [EventTime] datetime NOT NULL,
    [EventUser] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    CONSTRAINT [PK_Machine] PRIMARY KEY CLUSTERED ([Machine] ASC)
);
GO
